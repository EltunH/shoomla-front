// Gate BG1b round 1, checker D: effects of role levels and toggles on signed-in users (RS3b J-20 / J-21, RE4-14, RE5),
// and who can reach the editor. Part «effect»: the Sahib changes the Operator on Quba, then operator@ signs in in the
// same page (the mock store lives in the page). Part «who»: non-owners and partial-scope / «Bütün bağlar» owners.
// Usage: node scripts/parity/gates/bg1b/D-app-effects.mjs [width] [effect|who]
import { openApp } from '../../proto.mjs';
import { start, show, wait, pickFarm, watch, toastsOf, overflow } from './D-h.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'effect';
const browser = await start();
const BANNER = 'Bu modulda rolunuz yalnız baxışdır';
const WRITE = /^(\+|Yeni|Əlavə|Alış|Sayım|Transfer|İmport|Plan|Toplu|Satış|Ödəniş|Davamiyyət|Tamamla|Ləğv)/;

async function openMenu(page) {
  if (width >= 768) return;
  const b = page.getByRole('button', { name: 'Menyunu aç' });
  if (await b.isVisible().catch(() => false)) { await b.click(); await wait(page, 400); }
}
async function closeMenu(page) { if (width < 768) { await page.keyboard.press('Escape'); await wait(page, 300); } }
async function navItems(page) {
  await openMenu(page);
  const nav = page.getByRole('navigation', { name: 'Əsas menyu' }).last();
  await nav.waitFor({ timeout: 8000 });
  const items = await nav.getByRole('link').evaluateAll((ls) => ls.map((a) => a.getAttribute('aria-label') ?? a.innerText.trim()));
  await closeMenu(page);
  return items;
}
async function go(page, path) {
  await page.evaluate((p) => { history.pushState({}, '', p); dispatchEvent(new PopStateEvent('popstate')); }, path);
  await wait(page, 1200);
}
const mainState = (page) => page.evaluate(([banner, write]) => {
  const main = document.querySelector('main');
  const text = main?.innerText ?? '';
  const buttons = [...(main?.querySelectorAll('button') ?? [])].filter((b) => b.getBoundingClientRect().width > 0 && !b.disabled).map((b) => b.innerText.trim()).filter((t) => new RegExp(write).test(t));
  return { path: location.pathname, banner: text.includes(banner), writes: [...new Set(buttons)].slice(0, 8), money: (text.match(/₼/g) || []).length, gizli: (text.match(/gizli/g) || []).length, ixrac: [...(main?.querySelectorAll('button') ?? [])].some((b) => /İxrac/.test(b.innerText)) };
}, [BANNER, WRITE.source]);
async function signOutIn(page, email) {
  await openMenu(page);
  await page.getByRole('button', { name: 'Çıxış' }).last().click();
  await page.getByLabel('E-poçt').waitFor({ timeout: 8000 });
  await page.getByLabel('E-poçt').fill(email);
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await wait(page, 1800);
}
async function setRole(page, role, levels, toggles = []) {
  await page.getByRole('button', { name: `Rolun icazələrini redaktə et: ${role}` }).click();
  const modal = page.getByRole('dialog', { name: `Rol icazələri — ${role}` });
  for (const [module, level] of levels) { await modal.getByRole('button', { name: `${module}: ${level}` }).click(); await wait(page, 800); }
  for (const name of toggles) { await modal.getByRole('switch', { name }).click(); await wait(page, 800); }
  await modal.getByRole('button', { name: 'Bağla', exact: true }).click();
  await wait(page, 400);
}
async function toUsers(page) {
  await go(page, '/registry/users');
  await page.getByRole('table', { name: 'Rol – icazə matrisi' }).waitFor({ timeout: 10000 });
}

try {
  if (part === 'effect') {
    const bad = []; const reqs = [];
    const page = await openApp(browser, '/registry/users', width);
    watch(page, bad, reqs);
    await pickFarm(page, 'Quba Bağı');
    await page.getByRole('table', { name: 'Rol – icazə matrisi' }).waitFor({ timeout: 10000 });
    // Baseline: operator@ before any change
    await signOutIn(page, 'operator@shoomla.az');
    show('E0 operator baseline landing / nav', [new URL(page.url()).pathname, await navItems(page)]);
    await go(page, '/materials');
    show('E0 operator Materiallar (money)', await mainState(page));
    await signOutIn(page, 'sahib@shoomla.az');
    await toUsers(page);
    await pickFarm(page, 'Quba Bağı');
    await setRole(page, 'Operator', [['Texnika', 'Tam'], ['Sahə işləri', 'Baxır'], ['Maliyyə', 'Baxır']]);
    await signOutIn(page, 'operator@shoomla.az');
    show('E1 operator landing (proto E2b /field-work)', new URL(page.url()).pathname);
    show('E1 operator nav (proto: Sahə işləri, Materiallar, Maliyyə, Suvarma, Texnika)', await navItems(page));
    await go(page, '/field-work');
    show('E1 Sahə işləri (Baxır)', await mainState(page));
    await go(page, '/machinery');
    show('E1 Texnika (Tam)', await mainState(page));
    await go(page, '/finance');
    show('E1 Maliyyə (Baxır)', await mainState(page));
    await go(page, '/materials');
    show('E1 Materiallar (Baxır, money toggle off)', await mainState(page));
    await go(page, '/registry');
    show('E1 /registry (Görmür) ->', await mainState(page));
    await go(page, '/audit');
    show('E1 /audit (Görmür) ->', (await mainState(page)).path);
    // money toggle on
    await signOutIn(page, 'sahib@shoomla.az');
    await toUsers(page);
    await pickFarm(page, 'Quba Bağı');
    await setRole(page, 'Operator', [], ['Maliyyə: Pul məbləğlərini görür']);
    await signOutIn(page, 'operator@shoomla.az');
    await go(page, '/materials');
    show('E2 Materiallar with money toggle on', await mainState(page));
    // everything Görmür -> sign-in refused
    await signOutIn(page, 'sahib@shoomla.az');
    await toUsers(page);
    await pickFarm(page, 'Quba Bağı');
    await setRole(page, 'Operator', [['Sahə işləri', 'Görmür'], ['Materiallar & Anbar', 'Görmür'], ['Maliyyə', 'Görmür'], ['Suvarma & Göllər', 'Görmür'], ['Texnika', 'Görmür']]);
    show('E3 Operator column Quba', await page.evaluate(() => { const t = document.querySelector('table[aria-label="Rol – icazə matrisi"]'); const i = [...t.querySelectorAll('thead th')].findIndex((h) => h.innerText.trim() === 'OPERATOR'); return [...t.querySelectorAll('tbody tr')].map((r) => r.children[i].innerText.trim()).join(''); }));
    await signOutIn(page, 'operator@shoomla.az');
    show('E3 operator sign-in with no module', { path: new URL(page.url()).pathname, toasts: await toastsOf(page), alerts: await page.locator('[role="alert"]').allInnerTexts() });
    show('E9 overflow', await overflow(page));
    show('E9 bad', bad);
    await page.context().close();
  }

  if (part === 'export') {
    // Operator with Maliyyə «Baxır» and «Pul məbləğlərini görür» off (its default): the finance «İxrac» drawer.
    const bad = []; const reqs = [];
    const page = await openApp(browser, '/registry/users', width);
    watch(page, bad, reqs, /\/v1\/exports/);
    await pickFarm(page, 'Quba Bağı');
    await page.getByRole('table', { name: 'Rol – icazə matrisi' }).waitFor({ timeout: 10000 });
    await setRole(page, 'Operator', [['Maliyyə', 'Baxır']]);
    await signOutIn(page, 'operator@shoomla.az');
    await go(page, '/finance');
    await page.getByRole('main').getByRole('button', { name: /İxrac/ }).first().click(); await wait(page, 800);
    const d = page.getByRole('dialog').last();
    show('X1 export drawer types', await d.evaluate((e) => e.innerText.split('\n').map((t) => t.trim()).filter(Boolean).slice(0, 24)));
    const dl = d.getByRole('button', { name: /Endir|Yüklə|İxrac et|CSV/ }).last();
    if (await dl.count()) {
      await dl.click(); await wait(page, 1500);
      show('X1 after download click', { toasts: await toastsOf(page), bad: bad.slice(-4) });
    }
    await page.context().close();
  }

  if (part === 'who') {
    for (const email of ['menecer@shoomla.az', 'muhasib@shoomla.az', 'baxis@shoomla.az', 'aqronom@shoomla.az']) {
      const bad = []; const reqs = [];
      const page = await openApp(browser, '/registry/users', width, 900, email);
      watch(page, bad, reqs);
      await wait(page, 1200);
      const st = await page.evaluate(() => ({ path: location.pathname, card: !!document.querySelector('table[aria-label="Rol – icazə matrisi"]'), pencils: document.querySelectorAll('[aria-label^="Rolun icazələrini redaktə et"]').length, text: document.querySelector('main')?.innerText.split('\n').slice(0, 3) }));
      show(`W1 ${email} /registry/users`, st);
      // direct API write attempt as this caller
      const put = await page.evaluate(async () => {
        const r = await fetch('/v1/roles/OPERATOR/modules/machinery', { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ farmId: 'f1', level: 'FULL', updatedAt: '2026-11-20T00:00:00.000Z' }) });
        return r.status;
      });
      show(`W1 ${email} PUT role (no token header)`, put);
      show(`W1 ${email} bad`, bad);
      await page.context().close();
    }
    for (const email of ['yeni@shoomla.az', 'sezon@shoomla.az', 'teskilat@shoomla.az', 'bos@shoomla.az']) {
      const bad = []; const reqs = [];
      const page = await openApp(browser, '/registry/users', width, 900, email);
      watch(page, bad, reqs);
      await wait(page, 1500);
      const card = () => page.evaluate(() => { const h = [...document.querySelectorAll('main h2')].find((e) => e.textContent.trim() === 'Rol – icazə matrisi'); const box = h?.parentElement?.parentElement; return box ? { text: box.innerText.split('\n').slice(0, 4), buttons: [...box.querySelectorAll('button')].slice(0, 4).map((b) => `${b.getAttribute('aria-label') ?? b.innerText.trim()} disabled=${b.disabled}`), table: !!box.querySelector('table') } : { path: location.pathname, main: document.querySelector('main')?.innerText.split('\n').slice(0, 2) }; });
      show(`W2 ${email} card`, await card());
      const farms = await page.getByRole('button', { name: /^Bağ seçimi/ }).click().then(() => page.getByRole('menuitemradio').allInnerTexts()).catch(() => []);
      await page.keyboard.press('Escape');
      show(`W2 ${email} farms`, farms.map((f) => f.split('\n')[0]));
      const pick = farms.map((f) => f.split('\n')[0]).find((f) => f !== 'Bütün bağlar');
      if (pick) {
        await pickFarm(page, pick);
        show(`W2 ${email} card on ${pick}`, await card());
        const pencil = page.locator('[aria-label^="Rolun icazələrini redaktə et"]').first();
        if (await pencil.count()) {
          await pencil.click(); await wait(page, 500);
          const d = page.getByRole('dialog').last();
          const btn = d.locator('[role="group"] button[aria-pressed="false"]').first();
          const label = await btn.getAttribute('aria-label');
          await btn.click(); await wait(page, 1200);
          show(`W2 ${email} pick ${label}`, { reqs: reqs.slice(-2), toasts: await toastsOf(page), pressed: await d.locator(`[aria-label="${label}"]`).getAttribute('aria-pressed') });
          await d.getByRole('button', { name: 'Bağla', exact: true }).click(); await wait(page, 300);
        }
        if (await page.getByRole('button', { name: 'Yeni rol', exact: true }).isEnabled().catch(() => false)) {
          await page.getByRole('button', { name: 'Yeni rol', exact: true }).click(); await wait(page, 300);
          await page.getByLabel(/^Rol adı/).fill(`QA ${email.slice(0, 4)}`);
          await page.getByRole('dialog').getByRole('button', { name: 'Əlavə et' }).click(); await wait(page, 1000);
          show(`W2 ${email} Yeni rol`, { reqs: reqs.slice(-1), toasts: await toastsOf(page), open: await page.getByRole('dialog').count() });
          if (await page.getByRole('dialog').count()) await page.getByRole('dialog').getByRole('button', { name: 'Ləğv et' }).click();
        }
      }
      show(`W2 ${email} footer`, await page.evaluate(() => document.querySelector('main')?.innerText.split('\n').find((t) => /sabitdir|hər bağda ayrıca/.test(t)) ?? null));
      show(`W2 ${email} bad`, bad);
      await page.context().close();
    }
  }
} finally {
  await browser.close();
}
