// Group AU pre-gate reader checks (docs/inventory/drafts/au-pregate-readers.md): the screens outside each AU slice that
// read what the slice changed, on the app (MSW mock, http://localhost:5173, the running `npx vite`). Parts:
//   au1  party list cells / card (PartyList → PartyTable / PartyCardList): the other party tabs (Torpaq sahibləri,
//        Təchizatçılar), «Bütün bağlar» (view only), the reading roles (Baxış, Menecer);
//   au2  PartyFormDialog quick adds not in au2-app.mjs: Gəlir (customer), Məsrəf, Sərmayə, Anbar alışı (supplier):
//        placeholders, the 2-letter gate, a same-type duplicate (selected), a switched-off duplicate, a clash, and
//        the inline «+ «name» — yeni … kimi əlavə et» on a used name (useQuickParty reads the same 422);
//   au3  a «Yeni bağ» from «Bütün bağlar», then readers not in au3-app.mjs: the period lock modal (info list, scope
//        count), Dashboard and Maliyyə under «Bütün bağlar» (farmId=all), Reyestr › Sistem girişi (user form farm
//        boxes, Kassa icazəsi rows);
//   au4  the login screen's readers: a deep link (RequireAuth `from`) through «Parolu unutmusunuz?» and back, the
//        refusals (deactivated / locked / invite pending), the BW6 invite link then a sign-in, a user the Sahib
//        deactivates in the same page signs in.
// Every part opens its own page (a fresh mock). The dev server reloads a page when a repo file changes (another agent
// may edit src/): a «RELOAD» line voids the rest of that part. Console errors and 4xx/5xx answers are printed per part.
// Usage: node scripts/parity/s3-au/au-pregate-app.mjs [width=1280] [part=all]
import { chromium, start, show, wait, toasts, clearToasts, navTo, financeTab, pickFarm } from '../s3-rc/rcx-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const on = (name) => part === 'all' || part === name;
const phone = width < 768;
const browser = await chromium.launch();
const APP = 'http://localhost:5173';

const step = async (tag, fn) => { try { await fn(); } catch (e) { show(`${tag} FAILED`, String(e).split('\n')[0]); } };
const top = (p) => p.locator('[role=dialog]').last();
const dialogs = (p) => p.evaluate(() => [...document.querySelectorAll('[role=dialog]')].map((d) => d.getAttribute('aria-label') || d.querySelector('h2')?.innerText || d.innerText.slice(0, 30)));
const closeAll = async (p) => { for (let i = 0; i < 4 && (await dialogs(p)).length; i += 1) { await p.keyboard.press('Escape'); await wait(p, 300); } };
const overflow = (p) => p.evaluate(() => ({ docW: document.documentElement.scrollWidth, innerW: innerWidth }));
const boxOf = (loc) => loc.evaluate((e) => { const r = e.getBoundingClientRect(); return `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`; });

/** Watches a page: console errors, page errors, API answers >= 400 (path + status), and `farmId=all` requests. */
function watch(p, tag) {
  const log = { console: [], http: [], all: [] };
  p.on('console', (m) => { if (m.type() === 'error') log.console.push(m.text().slice(0, 160)); });
  p.on('pageerror', (e) => log.console.push(`pageerror ${String(e).slice(0, 160)}`));
  p.on('response', (r) => {
    const u = new URL(r.url());
    if (!u.pathname.startsWith('/v1/') && !u.pathname.includes('/api/')) return;
    if (r.status() >= 400) log.http.push(`${r.request().method()} ${u.pathname}${u.search} ${r.status()}`);
  });
  p.on('request', (r) => { if (r.url().includes('farmId=all')) log.all.push(new URL(r.url()).pathname); });
  return () => show(`${tag} watch`, { console: log.console, http: log.http, farmIdAll: [...new Set(log.all)] });
}

/** A signed-out page on `path` (the login screen), watched. */
async function signedOut(path) {
  const p = await (await browser.newContext({ viewport: { width, height: 900 } })).newPage();
  await p.goto(APP + path);
  await p.waitForLoadState('networkidle');
  await wait(p, 600);
  p.on('load', () => console.log(`RELOAD (run void): ${p.url()}`));
  return p;
}
const signIn = async (p, email, password = 'demo1234') => {
  await p.getByLabel('E-poçt').fill(email);
  await p.getByLabel('Parol').fill(password);
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForLoadState('networkidle');
  await wait(p, 900);
};
const loginBox = (p) => p.evaluate(() => [...document.querySelectorAll('[role=alert], form p, form div')].map((e) => e.innerText.trim()).filter((t) => /deaktiv|yanlışdır|kilid/i.test(t)).slice(0, 2));

const rows = (p) => p.locator('main table tbody tr');
const cards = (p) => p.locator('main ul > li').filter({ visible: true });
/** Clicks the first party's second text cell (1280) or the card body away from the name (390), reads the dialog. */
async function openByCell(p, tag) {
  await clearToasts(p);
  if (!phone) {
    const cell = rows(p).first().locator('td').nth(1);
    show(`${tag} cell`, { text: (await cell.innerText()).trim(), cursor: await cell.evaluate((e) => getComputedStyle(e).cursor) });
    await cell.click({ position: { x: 5, y: 5 } });
  } else {
    const card = cards(p).first();
    const b = await card.boundingBox();
    show(`${tag} card`, { text: (await card.innerText()).split('\n').slice(0, 3), box: await boxOf(card) });
    await p.mouse.click(b.x + b.width - 12, b.y + b.height - 10);
  }
  await wait(p, 600);
  const d = await dialogs(p);
  const t = d.length ? (await top(p).innerText()).split('\n').map((x) => x.trim()).filter(Boolean) : [];
  show(`${tag} opened`, { dialogs: d, head: t.slice(0, 3), edit: t.filter((x) => /^Redaktə|^Sil$/.test(x)), overflow: await overflow(p) });
  await closeAll(p);
}

try {
  if (on('au1')) {
    for (const [email, tabs] of [['sahib@shoomla.az', ['landowners', 'suppliers']], ['baxis@shoomla.az', ['customers', 'landowners']], ['menecer@shoomla.az', ['customers']]]) {
      const p = await start(browser, `/registry/${tabs[0]}`, width, email);
      const done = watch(p, `A1 ${email}`);
      for (const tab of tabs) {
        await step(`A1 ${email} ${tab}`, async () => {
          if (!p.url().endsWith(`/registry/${tab}`)) { await p.evaluate((to) => { history.pushState({}, '', to); dispatchEvent(new PopStateEvent('popstate')); }, `/registry/${tab}`); await wait(p, 1200); }
          show(`A1 ${email} ${tab} edit buttons in list`, await p.locator('main').getByRole('button', { name: /^Redaktə/ }).count());
          await openByCell(p, `A1 ${email} ${tab}`);
        });
      }
      if (email === 'sahib@shoomla.az') {
        await step('A1 all farms customers', async () => {
          await p.evaluate(() => { history.pushState({}, '', '/registry/customers'); dispatchEvent(new PopStateEvent('popstate')); });
          await wait(p, 1000);
          await pickFarm(p, 'Bütün bağlar');
          await openByCell(p, 'A1 all farms customers');
        });
      }
      done();
      await p.context().close();
    }
  }

  if (on('au2')) {
    const p = await start(browser, '/finance', width);
    const done = watch(p, 'A2');
    const drawers = [
      ['Gəlir', 'Yeni gəlir', 'müştəri axtar və ya yeni ad yaz…', /Yeni müştəri əlavə et/, 'aaf meyve mmc', 'agrokimya mmc'],
      ['Məsrəf', 'Yeni məsrəf', 'təchizatçı axtar və ya yeni ad yaz…', /Yeni təchizatçı əlavə et/, 'agrokimya mmc', 'aaf meyvə mmc'],
      ['Sərmayə', 'Sərmayə əlavə et', 'təchizatçı axtar və ya yeni ad yaz…', /Yeni təchizatçı əlavə et/, 'yara azerbaijan', null],
      ['Anbar', 'Alış', 'təchizatçı axtar və ya yeni ad yaz…', /Yeni təchizatçı əlavə et/, 'box pak mmc', null],
    ];
    for (const [tab, button, ph, full, dup, clash] of drawers) {
      await step(`A2 ${tab}`, async () => {
        await closeAll(p);
        if (tab === 'Anbar') await navTo(p, width, '/materials');
        else await financeTab(p, width, tab);
        await p.locator('main').getByRole('button', { name: button, exact: true }).first().click();
        await wait(p, 900);
        const drawer = top(p);
        const box = drawer.getByPlaceholder(ph).first();
        const openFull = async () => {
          await box.click(); await box.fill('');
          await wait(p, 300);
          await p.getByText(full).first().click();
          await wait(p, 600);
          return top(p);
        };
        let form = await openFull();
        show(`A2 ${tab} form`, { title: (await form.innerText()).split('\n')[0], placeholders: await form.locator('input, textarea').evaluateAll((a) => a.map((i) => i.placeholder).filter(Boolean)) });
        const save = form.getByRole('button', { name: 'Əlavə et' });
        for (const v of ['a', ' a ', 'ab']) { await form.getByLabel(/^Ad/).fill(v); await wait(p, 120); show(`A2 ${tab} gate «${v}»`, await save.isDisabled()); }
        await form.getByLabel(/^Telefon/).fill('');
        await form.getByLabel(/^Telefon/).pressSequentially('+994 abc 50');
        show(`A2 ${tab} phone typed «+994 abc 50»`, await form.getByLabel(/^Telefon/).inputValue());
        await form.getByLabel(/^Ad/).fill(dup);
        await clearToasts(p);
        await save.click();
        await wait(p, 900);
        show(`A2 ${tab} duplicate «${dup}»`, { toasts: await toasts(p), dialogs: await dialogs(p), picked: await box.inputValue() });
        if (clash) {
          form = await openFull();
          await form.getByLabel(/^Ad/).fill(clash);
          await clearToasts(p);
          await form.getByRole('button', { name: 'Əlavə et' }).click();
          await wait(p, 900);
          show(`A2 ${tab} other type «${clash}»`, { toasts: await toasts(p), dialogs: await dialogs(p) });
          await p.keyboard.press('Escape'); await wait(p, 300);
        }
        if (tab === 'Gəlir') {
          // «Fermer Kooperativi» is a switched-off customer of Quba (fixtures pty-c-05): not in the picker.
          form = await openFull();
          await form.getByLabel(/^Ad/).fill('fermer kooperativi');
          await clearToasts(p);
          await form.getByRole('button', { name: 'Əlavə et' }).click();
          await wait(p, 900);
          show('A2 Gəlir switched-off duplicate', { toasts: await toasts(p), dialogs: await dialogs(p), picked: await box.inputValue() });
          await closeAll(p);
          await financeTab(p, width, 'Gəlir');
          await p.locator('main').getByRole('button', { name: button, exact: true }).first().click();
          await wait(p, 900);
          const b2 = top(p).getByPlaceholder(ph).first();
          await b2.click(); await b2.fill('Fermer Kooperativi'); await wait(p, 400);
          const opts = await p.locator('[role=listbox]').last().innerText().then((x) => x.split(/\n/), () => []);
          show('A2 Gəlir inline options for a switched-off name', opts);
          const quick = p.getByText(/yeni müştəri kimi əlavə et/);
          if (await quick.count()) {
            await clearToasts(p);
            await quick.first().click();
            await wait(p, 900);
            show('A2 Gəlir inline quick add of a used name', { toasts: await toasts(p), picked: await b2.inputValue(), dialogs: await dialogs(p) });
          }
          // Another type's name typed inline (a supplier of Quba as a customer).
          await b2.click(); await b2.fill('AgroKimya MMC'); await wait(p, 400);
          const quick2 = p.getByText(/yeni müştəri kimi əlavə et/);
          if (await quick2.count()) {
            await clearToasts(p);
            await quick2.first().click();
            await wait(p, 900);
            show('A2 Gəlir inline quick add of another type’s name', { toasts: await toasts(p), picked: await b2.inputValue() });
          }
        }
        await closeAll(p);
      });
    }
    done();
    await p.context().close();
  }

  if (on('au3')) {
    const p = await start(browser, '/', width);
    const done = watch(p, 'A3');
    const trigger = p.locator('header button[aria-label^="Bağ seçimi"]').first();
    await step('A3 create', async () => {
      await pickFarm(p, 'Bütün bağlar');
      await trigger.click(); await wait(p, 300);
      await p.getByRole('menuitem', { name: 'Yeni bağ yarat' }).click(); await wait(p, 600);
      const f = p.getByRole('dialog', { name: 'Yeni bağ' });
      await f.getByLabel(/^Bağın adı/).fill('AU Xaçmaz Bağı');
      await f.getByRole('button', { name: 'Bağı yarat' }).click();
      await wait(p, 1500);
      show('A3 created', { toasts: await toasts(p), path: new URL(p.url()).pathname, trigger: (await trigger.innerText()).replace(/\n/g, ' | ') });
    });
    await step('A3 lock modal on the new farm', async () => {
      await navTo(p, width, '/finance');
      await p.locator('main').getByRole('button', { name: /^(Dövr kilidi|Kilid:)/ }).first().click();
      await wait(p, 700);
      const t = (await top(p).innerText()).split('\n').map((x) => x.trim()).filter(Boolean);
      show('A3 lock modal', { lines: t.filter((x) => /Hazırkı|Yalnız|Bütün bağlara|kilid yoxdur/.test(x)), box: await boxOf(top(p)), overflow: await overflow(p) });
      await closeAll(p);
    });
    await step('A3 all farms readers', async () => {
      await pickFarm(p, 'Bütün bağlar');
      await navTo(p, width, '/');
      await wait(p, 800);
      show('A3 dashboard all', (await p.locator('main').innerText()).split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 14));
      await navTo(p, width, '/finance');
      const chip = p.locator('main').getByRole('button', { name: /^(Dövr kilidi|Kilid:)/ }).first();
      show('A3 finance all chip', await chip.innerText().catch(() => 'none'));
      await chip.click(); await wait(p, 700);
      show('A3 lock modal all', (await top(p).innerText()).split('\n').map((x) => x.trim()).filter((x) => /Hazırkı|bağ seçin/.test(x)));
      await closeAll(p);
    });
    await step('A3 registry users', async () => {
      await p.evaluate(() => { history.pushState({}, '', '/registry/users'); dispatchEvent(new PopStateEvent('popstate')); });
      await wait(p, 1200);
      await p.getByRole('button', { name: 'Yeni istifadəçi' }).click(); await wait(p, 500);
      const boxes = () => top(p).getByRole('checkbox').evaluateAll((a) => a.map((c) => `${c.getAttribute('aria-label') || c.closest('label')?.innerText.trim()}=${c.checked}`));
      show('A3 user form farm boxes', await boxes());
      await top(p).getByRole('checkbox', { name: 'Bütün bağlar' }).uncheck(); await wait(p, 300);
      show('A3 user form farm boxes after «Bütün bağlar» off', await boxes());
      await closeAll(p);
      const row = p.getByRole('table', { name: 'İstifadəçilər' }).locator('tbody tr').filter({ hasText: 'Leyla Məmmədova' }).first();
      await row.getByRole('button', { name: 'Kassa icazəsi — kim pul verə / qəbul edə bilər' }).click();
      await wait(p, 600);
      show('A3 kassa modal farms', (await top(p).innerText()).split('\n').map((x) => x.trim()).filter((x) => /Bağı|bağ/.test(x)));
      await closeAll(p);
    });
    done();
    await p.context().close();
  }

  if (on('au4')) {
    await step('A4 deep link through forgot', async () => {
      const p = await signedOut('/finance');
      const done = watch(p, 'A4a');
      show('A4a path', new URL(p.url()).pathname);
      await p.getByLabel('E-poçt').fill('muhasib@shoomla.az');
      await p.getByRole('link', { name: /Parolu unutmusunuz/ }).click(); await wait(p, 500);
      show('A4a forgot e-mail', await p.getByLabel('E-poçt').inputValue());
      await p.getByRole('link', { name: 'Girişə qayıt' }).first().click(); await wait(p, 500);
      show('A4a back e-mail', await p.getByLabel('E-poçt').inputValue());
      await p.getByLabel('Parol').fill('demo1234');
      await p.getByRole('button', { name: 'Daxil ol' }).click();
      await p.waitForLoadState('networkidle'); await wait(p, 900);
      show('A4a after sign-in path (from = /finance)', new URL(p.url()).pathname);
      done();
      await p.context().close();
    });
    await step('A4 refusals and the invite link', async () => {
      const p = await signedOut('/login');
      const done = watch(p, 'A4b');
      for (const [email, pw] of [['sebuhi@shoomla.az', 'demo1234'], ['sebuhi@shoomla.az', 'yanlis123'], ['elsen@shoomla.az', 'demo1234'], ['aysel@shoomla.az', 'demo1234']]) {
        await signIn(p, email, pw);
        show(`A4b ${email} / ${pw}`, { path: new URL(p.url()).pathname, box: await loginBox(p) });
      }
      const alert = p.locator('[role=alert]').filter({ hasText: /deaktiv edilib|yanlışdır/ }).first();
      if (await alert.count()) show('A4b refusal box geometry', { box: await boxOf(alert), overflow: await overflow(p) });
      await p.evaluate(() => { history.pushState({}, '', '/parol-teyin-et?token=demo-invite-aysel'); dispatchEvent(new PopStateEvent('popstate')); });
      await wait(p, 900);
      await p.getByLabel('Yeni parol').fill('aysel-yeni-1');
      await p.getByLabel('Parolu təkrarla').fill('aysel-yeni-1');
      await p.getByRole('button', { name: 'Parolu təyin et' }).click(); await wait(p, 900);
      show('A4b set password', (await p.locator('body').innerText()).split('\n').filter((x) => /təyin edildi|etibarsız/.test(x)));
      await p.getByRole('link', { name: 'Daxil ol' }).click(); await wait(p, 600);
      show('A4b login e-mail after the set page', await p.getByLabel('E-poçt').inputValue());
      await signIn(p, 'aysel@shoomla.az', 'aysel-yeni-1');
      show('A4b aysel signed in', { path: new URL(p.url()).pathname, box: await loginBox(p) });
      done();
      await p.context().close();
    });
    await step('A4 Sahib deactivates a user, that user signs in', async () => {
      const p = await start(browser, '/registry/users', width);
      const done = watch(p, 'A4c');
      await p.getByRole('table', { name: 'İstifadəçilər' }).waitFor({ timeout: 8000 });
      const row = p.getByRole('table', { name: 'İstifadəçilər' }).locator('tbody tr').filter({ hasText: 'Tural Quliyev' }).first();
      await row.getByRole('switch').click(); await wait(p, 500);
      await top(p).getByRole('button', { name: 'Deaktiv et' }).click(); await wait(p, 800);
      show('A4c switch', await row.getByRole('switch').getAttribute('aria-checked'));
      if (phone) { await p.getByRole('button', { name: 'Menyunu aç' }).click(); await wait(p, 400); }
      await p.getByRole('button', { name: 'Çıxış' }).last().click();
      await p.waitForLoadState('networkidle'); await wait(p, 900);
      show('A4c login e-mail after logout', await p.getByLabel('E-poçt').inputValue());
      await signIn(p, 'menecer@shoomla.az');
      show('A4c menecer', { path: new URL(p.url()).pathname, box: await loginBox(p) });
      await signIn(p, 'menecer@shoomla.az', 'yanlis123');
      show('A4c menecer wrong password', { box: await loginBox(p) });
      done();
      await p.context().close();
    });
  }
} finally {
  await browser.close();
}
