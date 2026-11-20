// Group RE sub-slice RE5 (docs/inventory/drafts/registry-role-editor-re.md RE5-1 .. RE5-18): the app reads the caller's
// levels and toggles per farm from `/me` (`permissions`, AN-314). Part A signs in as each seed user and records, per farm
// of its header, the nav, the landing page and the write controls of every module it sees (the read-only banner and the
// header's write buttons). Part B is the prototype's effect run (live L-5, scripts/parity/s3-re/out/re-proto-*-effect.txt:
// Operator · Texnika Tam, Sahə işləri Baxır, Maliyyə Baxır, then the Operator signs in) done in the app, and a per-farm
// user (Menecer on Quba, Baxış on Şamaxı) and a created-role user, both set up through the UI by the Sahib, signing in
// in the same page (the mock store lives in the page; a reload resets it). Every /v1 answer >= 400, console errors and
// page overflow are listed. App: http://localhost:5173 (`npx vite`).
// Usage: node scripts/parity/s3-bw/re5-app.mjs [width] [part=all] > scripts/parity/s3-bw/out/re5-app-<width>.txt
import { openApp } from '../proto.mjs';
import { chromium, wait } from '../s3-rs/rs-h.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const browser = await chromium.launch();
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const PATHS = {
  'İdarə paneli': '/',
  'Bağlar & Torpaq': '/orchards',
  'Əkmələr & Mövsümlər': '/plantings',
  'Sahə işləri': '/field-work',
  'Materiallar & Anbar': '/materials',
  Maliyyə: '/finance',
  Aqronomluq: '/agronomy',
  'Suvarma & Göllər': '/irrigation',
  Texnika: '/machinery',
  Reyestr: '/registry',
  Xəbərdarlıqlar: '/alerts',
  'Audit jurnalı': '/audit',
};
const BANNER = 'Bu modulda rolunuz yalnız baxışdır';
const WRITE = /^(\+|Yeni|Əlavə|Alış|Sayım|Transfer|İmport|Plan|Toplu|Satış|Ödəniş|Davamiyyət yaz)/;

function watch(page, bad) {
  page.on('console', (m) => m.type() === 'error' && bad.push(`console: ${m.text().slice(0, 140)}`));
  page.on('response', (r) => {
    if (r.url().includes('/v1/') && r.status() >= 400)
      bad.push(`${r.status()} ${r.request().method()} ${new URL(r.url()).pathname}`);
  });
}

async function openMenu(page) {
  if (width >= 768) return;
  const button = page.getByRole('button', { name: 'Menyunu aç' });
  if (await button.isVisible().catch(() => false)) {
    await button.click();
    await wait(page, 400);
  }
}
async function closeMenu(page) {
  if (width < 768) {
    await page.keyboard.press('Escape');
    await wait(page, 300);
  }
}
async function navItems(page) {
  await openMenu(page);
  const nav = page.getByRole('navigation', { name: 'Əsas menyu' }).last();
  await nav.waitFor({ timeout: 8000 });
  const items = (await nav.getByRole('link').evaluateAll((links) =>
    links.map((a) => a.getAttribute('aria-label') ?? a.innerText.trim()),
  )).filter((text) => text in PATHS);
  await closeMenu(page);
  return items;
}
async function farms(page) {
  await page.getByRole('button', { name: /^Bağ seçimi/ }).click();
  const names = await page.getByRole('menuitemradio').allInnerTexts();
  await page.keyboard.press('Escape');
  return names.map((name) => name.split('\n')[0].trim());
}
async function pickFarm(page, name) {
  await page.getByRole('button', { name: /^Bağ seçimi/ }).click();
  await page.getByRole('menuitemradio', { name: new RegExp(`^${name}`) }).click();
  await wait(page, 700);
}
const overflow = (p) =>
  p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);

/** One module: the banner and the visible write buttons of its main area. */
async function controls(page, label) {
  await openMenu(page);
  await page.getByRole('navigation', { name: 'Əsas menyu' }).last().getByRole('link', { name: label }).click();
  await wait(page, 900);
  return page.evaluate(
    ([banner, write]) => {
      const main = document.querySelector('main');
      const text = main?.innerText ?? '';
      const buttons = [...(main?.querySelectorAll('button') ?? [])]
        .filter((b) => b.getBoundingClientRect().width > 0 && !b.disabled)
        .map((b) => b.innerText.trim())
        .filter((t) => new RegExp(write).test(t));
      return { banner: text.includes(banner), writes: [...new Set(buttons)].slice(0, 6) };
    },
    [BANNER, WRITE.source],
  );
}

async function signOutIn(page, email) {
  await openMenu(page);
  await page.getByRole('button', { name: 'Çıxış' }).last().click();
  await page.getByLabel('E-poçt').waitFor({ timeout: 8000 });
  await page.getByLabel('E-poçt').fill(email);
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await wait(page, 1500);
}

/** Every farm of the header: the nav and each visible module's controls. */
async function survey(page, tag) {
  for (const farm of await farms(page)) {
    await pickFarm(page, farm);
    const nav = await navItems(page);
    show(`${tag} ${farm} nav`, nav);
    const rows = {};
    for (const label of nav) rows[label] = await controls(page, label);
    show(`${tag} ${farm} controls`, rows);
  }
}

if (part === 'all' || part === 'seed') {
  for (const email of [
    'sahib@shoomla.az',
    'muhasib@shoomla.az',
    'menecer@shoomla.az',
    'aqronom@shoomla.az',
    'operator@shoomla.az',
    'baxis@shoomla.az',
    'teskilat@shoomla.az',
    'sezonbaxis@shoomla.az',
  ]) {
    const bad = [];
    const page = await openApp(browser, '/login', width, 900, email);
    watch(page, bad);
    await wait(page, 800);
    show(`${email} landing`, new URL(page.url()).pathname);
    await survey(page, email);
    show(`${email} overflow`, await overflow(page));
    show(`${email} bad`, bad);
    await page.context().close();
  }
}

/** The Sahib's role modal on the header farm: picks levels and toggles. */
async function setRole(page, role, levels, toggles = []) {
  await page.getByRole('button', { name: `Rolun icazələrini redaktə et: ${role}` }).click();
  const modal = page.getByRole('dialog', { name: `Rol icazələri — ${role}` });
  for (const [module, level] of levels) {
    await modal.getByRole('button', { name: `${module}: ${level}` }).click();
    await wait(page, 700);
  }
  for (const name of toggles) {
    await modal.getByRole('switch', { name }).click();
    await wait(page, 700);
  }
  await modal.getByRole('button', { name: 'Bağla', exact: true }).click();
  await wait(page, 400);
}

if (part === 'all' || part === 'setup') {
  // B1: the prototype's effect run (L-5) in the app: Operator · Texnika Tam, Sahə işləri Baxır, Maliyyə Baxır on Quba.
  const bad = [];
  const page = await openApp(browser, '/registry/users', width);
  watch(page, bad);
  await pickFarm(page, 'Quba Bağı');
  await page.getByRole('table', { name: 'Rol – icazə matrisi' }).waitFor();
  await setRole(page, 'Operator', [
    ['Texnika', 'Tam'],
    ['Sahə işləri', 'Baxır'],
    ['Maliyyə', 'Baxır'],
  ]);
  await signOutIn(page, 'operator@shoomla.az');
  show('B1 operator landing (proto E2b Sahə işləri)', new URL(page.url()).pathname);
  show('B1 operator nav (proto E2)', await navItems(page));
  show('B1 Sahə işləri (proto E3 banner, E3b no writes)', await controls(page, 'Sahə işləri'));
  show('B1 Maliyyə (proto E4 banner + İxrac)', await controls(page, 'Maliyyə'));
  show(
    'B1 Maliyyə İxrac button',
    await page.getByRole('main').getByRole('button', { name: /İxrac/ }).count(),
  );
  await controls(page, 'Materiallar & Anbar');
  show(
    'B1 Materiallar money («gizli» / ₼ count; proto E5 shows money, app follows the money toggle Q488 a)',
    await page.evaluate(() => [
      (document.querySelector('main')?.innerText.match(/gizli/g) || []).length,
      (document.querySelector('main')?.innerText.match(/₼/g) || []).length,
    ]),
  );
  show('B1 overflow', await overflow(page));

  // B2: the Sahib makes a role «QA RE5 Rol» (Bağlar & Torpaq Baxır, Materiallar Tam on Quba), gives Nigar that role and
  // Tural Menecer on Quba, Baxış on Şamaxı, all through the UI.
  await signOutIn(page, 'sahib@shoomla.az');
  // In-app navigation only: a reload would reset the mock store.
  await openMenu(page);
  const mainNav = page.getByRole('navigation', { name: 'Əsas menyu' }).last();
  await mainNav.getByRole('link', { name: 'Reyestr' }).click();
  await wait(page, 600);
  await openMenu(page);
  await mainNav.getByRole('link', { name: 'Sistem girişi & Rollar' }).click();
  await wait(page, 900);
  await pickFarm(page, 'Quba Bağı');
  await page.getByRole('table', { name: 'Rol – icazə matrisi' }).waitFor();
  await page.getByRole('button', { name: 'Yeni rol', exact: true }).click();
  await page.getByLabel(/^Rol adı/).fill('QA RE5 Rol');
  await page.getByRole('button', { name: 'Əlavə et' }).click();
  await wait(page, 1000);
  await setRole(page, 'QA RE5 Rol', [
    ['Bağlar & Torpaq', 'Baxır'],
    ['Materiallar & Anbar', 'Tam'],
  ]);
  await page.getByRole('button', { name: 'Redaktə et: Nigar Həsənova' }).click();
  const nigar = page.getByRole('dialog', { name: 'Redaktə — istifadəçi' });
  await nigar.getByLabel(/^Rol/).first().selectOption({ label: 'QA RE5 Rol' });
  await nigar.getByRole('button', { name: 'Yadda saxla' }).click();
  await wait(page, 1200);
  await page.getByRole('button', { name: 'Redaktə et: Tural Quliyev' }).click();
  const tural = page.getByRole('dialog', { name: 'Redaktə — istifadəçi' });
  await tural.getByRole('checkbox', { name: 'Bütün bağlar' }).click();
  await tural.getByRole('checkbox', { name: 'Quba Bağı' }).click();
  await tural.getByRole('checkbox', { name: 'Şamaxı Bağı' }).click();
  await tural.getByLabel(/^Quba Bağı — rol/).selectOption('MANAGER');
  await tural.getByLabel(/^Şamaxı Bağı — rol/).selectOption('VIEWER');
  await tural.getByRole('button', { name: 'Yadda saxla' }).click();
  await wait(page, 1200);
  show('B2 toasts', await page.locator('[data-toast]').allInnerTexts());

  await signOutIn(page, 'baxis@shoomla.az');
  show('B3 created-role user landing', new URL(page.url()).pathname);
  await survey(page, 'B3 created-role user');

  await signOutIn(page, 'menecer@shoomla.az');
  show('B4 per-farm user landing', new URL(page.url()).pathname);
  await survey(page, 'B4 per-farm user');
  show('B overflow', await overflow(page));
  show('B bad', bad);
  await page.context().close();
}
await browser.close();
