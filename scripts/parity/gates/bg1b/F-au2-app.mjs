// Gate BG1b round 1, checker F: registry-party-form-au2.md F-1 .. F-20, B-1 .. B-23 on the app, Registry side.
// Save gate (create, edit), phone filter, placeholders per type, name / text limits, same-type duplicate, switched-off
// duplicate (Q505 a), ə/e name (Q451 b: similar note, a new party), cross-type clash, renames, double click, Escape /
// outside click, «Bütün bağlar» (no create). One page, client routes only (a reload resets the mock).
// Usage: node scripts/parity/gates/bg1b/F-au2-app.mjs [width] > scripts/parity/gates/bg1b/out/F-au2-app-<width>.txt
import { openApp } from '../../proto.mjs';
import { launchLocked } from './lock.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const wait = (p, ms = 500) => p.waitForTimeout(ms);
// Part filter (each run under 4 minutes): 1 = G H T E F, 2 = D X R, 3 = N A; no argument = all.
const PARTS = { 1: 'GHTEF', 2: 'DXR', 3: 'NA' }[process.argv[3]] ?? 'GHTEFDXRNA';
const step = async (tag, fn) => { if (!PARTS.includes(tag[0])) return; try { await fn(); } catch (e) { show(`${tag} FAILED`, String(e).split('\n')[0]); } };
const spa = async (p, path) => {
  await p.evaluate((to) => { history.pushState({}, '', to); dispatchEvent(new PopStateEvent('popstate')); }, path);
  await p.waitForLoadState('networkidle');
  await wait(p, 1200);
};
const toasts = (p) => p.evaluate(() => [...document.querySelectorAll('[data-toast]')].map((t) => t.innerText.trim().replace(/\s+/g, ' ')));
const clearToasts = async (p) => { for (let i = 0; i < 40 && (await toasts(p)).length; i += 1) await wait(p, 200); };
const dialogs = (p) => p.evaluate(() => [...document.querySelectorAll('[role=dialog]')].map((d) => d.querySelector('h2')?.innerText ?? d.innerText.slice(0, 30)));
const top = (p) => p.locator('[role=dialog]').last();
const rows = (p) => p.locator('main ul > li, main table tbody tr').filter({ visible: true }).count();
const closeAll = async (p) => { for (let i = 0; i < 3 && (await dialogs(p)).length; i += 1) { await p.keyboard.press('Escape'); await wait(p, 300); } };
const fieldErrors = (p) => top(p).evaluate((d) => [...d.querySelectorAll('[role=alert], [id$="-error"], p.text-danger')].map((e) => e.innerText.trim()).filter(Boolean));
const note = (p) => top(p).evaluate((d) => [...d.querySelectorAll('[role=status]')].map((e) => e.innerText.trim()).filter(Boolean));
const openNew = async (p, button) => {
  await p.locator('main').getByRole('button', { name: button }).first().click();
  await wait(p, 600);
  return { name: top(p).getByLabel(/^Ad/), save: top(p).getByRole('button', { name: /^(Əlavə et|Yadda saxla)$/ }) };
};
const btnState = (b) => b.evaluate((e) => `${e.disabled ? 'disabled' : 'enabled'}|${getComputedStyle(e).backgroundColor}|${getComputedStyle(e).cursor}`);

const browser = await launchLocked();
try {
  const p = await openApp(browser, '/registry/customers', width);
  const posts = [];
  p.on('request', (r) => { if (/\/v1\/parties(\/[^/?]+)?$/.test(new URL(r.url()).pathname) && r.method() !== 'GET') posts.push(`${r.method()} ${new URL(r.url()).pathname} ${(r.postData() ?? '').slice(0, 90)}`); });
  await wait(p, 1000);
  await step('G gate', async () => {
    const { name, save } = await openNew(p, 'Yeni müştəri');
    show('G box', await top(p).evaluate((d) => { const r = d.getBoundingClientRect(); return `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`; }));
    for (const v of ['', 'a', '  a  ', 'ab', ' a b ', '12']) {
      await name.fill(v);
      await wait(p, 150);
      show(`G «${v}»`, await btnState(save));
    }
    await name.fill('a');
    await save.click({ force: true }).catch(() => {});
    await wait(p, 300);
    show('G click at «a»', { dialogs: await dialogs(p), toasts: await toasts(p), errors: await fieldErrors(p) });
    await name.fill('a'.repeat(130));
    show('G 130 kept', (await name.inputValue()).length);
    await name.fill('');
    await name.press('Enter');
    await wait(p, 300);
    show('G Enter on empty name', { dialogs: await dialogs(p), errors: await fieldErrors(p), posts: posts.length });
  });
  await step('H phone', async () => {
    const tel = top(p).getByLabel(/^Telefon/);
    show('H attrs', await tel.evaluate((i) => `type ${i.type} inputmode ${i.inputMode} max ${i.maxLength} ph ${i.placeholder}`));
    for (const v of ['+994 (50) abc-12 x34', 'abc', '050.123.45.67', '50a1b', '12345678901234567890123456']) {
      await tel.fill('');
      await tel.pressSequentially(v);
      show(`H typed «${v}»`, await tel.inputValue());
    }
    await tel.fill('');
    await tel.focus();
    await p.keyboard.insertText('+994 abc 12 345 67 89 0000000');
    show('H pasted (insertText)', await tel.inputValue());
    await tel.fill('');
  });
  await step('T text limits', async () => {
    const d = top(p);
    show('T maxLength', await d.evaluate((x) => [...x.querySelectorAll('input, textarea')].map((i) => `${i.name || i.id}:${i.maxLength}`)));
    await d.getByLabel(/^Ad/).fill('Limit Yoxlama');
    await d.getByLabel(/^Ünvan/).fill('x'.repeat(201));
    const before = posts.length;
    await d.getByRole('button', { name: 'Əlavə et' }).click();
    await wait(p, 600);
    show('T address 201', { errors: await fieldErrors(p), newPosts: posts.length - before, dialogs: await dialogs(p) });
    await d.getByLabel(/^Ünvan/).fill('x'.repeat(200));
    await d.getByLabel(/^Qeyd/).fill('y'.repeat(201));
    await d.getByRole('button', { name: 'Əlavə et' }).click();
    await wait(p, 600);
    show('T note 201', { errors: await fieldErrors(p), newPosts: posts.length - before });
  });
  await step('E escape / outside', async () => {
    await p.keyboard.press('Escape');
    await wait(p, 300);
    show('E after Escape', await dialogs(p));
    await openNew(p, 'Yeni müştəri');
    await p.mouse.click(5, 5);
    await wait(p, 300);
    show('E after outside click', await dialogs(p));
    await closeAll(p);
  });
  await step('F placeholders', async () => {
    for (const [path, button] of [['/registry/customers', 'Yeni müştəri'], ['/registry/suppliers', 'Yeni təchizatçı'], ['/registry/landowners', 'Yeni torpaq sahibi']]) {
      await spa(p, path);
      await openNew(p, button);
      show(`F ${button}`, await top(p).evaluate((d) => [...d.querySelectorAll('input, textarea, select')].map((i) => `${i.labels?.[0]?.innerText.trim().split('\n')[0] ?? '?'}=${i.placeholder ?? ''}`)));
      show(`F ${button} text`, (await top(p).innerText()).split('\n').map((t) => t.trim()).filter(Boolean));
      await closeAll(p);
    }
  });
  await step('D same type', async () => {
    await spa(p, '/registry/customers');
    const before = await rows(p);
    for (const typed of ['bakı  marketləri asc', 'BAKI MARKETLƏRI ASC', 'fermer kooperativi']) {
      await clearToasts(p);
      const { name, save } = await openNew(p, 'Yeni müştəri');
      await name.fill(typed);
      await wait(p, 600);
      show(`D «${typed}» note before save`, await note(p));
      await save.click();
      await wait(p, 900);
      show(`D «${typed}»`, { toasts: await toasts(p), dialogs: await dialogs(p), rows: `${before} -> ${await rows(p)}` });
      await closeAll(p);
    }
    await clearToasts(p);
    const { name, save } = await openNew(p, 'Yeni müştəri');
    await name.fill('Aaf Meyve MMC');
    await wait(p, 700);
    show('D «Aaf Meyve MMC» (ə/e) note', await note(p));
    show('D «Aaf Meyve MMC» save', await btnState(save));
    await closeAll(p);
    await spa(p, '/registry/suppliers');
    await clearToasts(p);
    const s = await openNew(p, 'Yeni təchizatçı');
    const sBefore = await rows(p);
    await s.name.fill('AGROKIMYA MMC');
    await s.save.click();
    await wait(p, 900);
    show('S «AGROKIMYA MMC»', { toasts: await toasts(p), dialogs: await dialogs(p), rows: `${sBefore} -> ${await rows(p)}` });
    await closeAll(p);
    await spa(p, '/registry/landowners');
    await clearToasts(p);
    const o = await openNew(p, 'Yeni torpaq sahibi');
    await o.name.fill('QUBA BƏLƏDIYYƏSI');
    await o.save.click();
    await wait(p, 900);
    show('O «QUBA BƏLƏDIYYƏSI»', { toasts: await toasts(p), dialogs: await dialogs(p) });
    await closeAll(p);
  });
  await step('X other type', async () => {
    for (const [path, button, typed] of [['/registry/customers', 'Yeni müştəri', 'agrokimya mmc'], ['/registry/customers', 'Yeni müştəri', 'quba bələdiyyəsi'], ['/registry/landowners', 'Yeni torpaq sahibi', 'Bakı Marketləri ASC'], ['/registry/suppliers', 'Yeni təchizatçı', 'Araz Market ASC']]) {
      await spa(p, path);
      await clearToasts(p);
      const { name, save } = await openNew(p, button);
      await name.fill(typed);
      await save.click();
      await wait(p, 900);
      show(`X ${button} «${typed}»`, { toasts: await toasts(p), dialogs: await dialogs(p) });
      await closeAll(p);
    }
  });
  await step('R rename', async () => {
    await spa(p, '/registry/customers');
    for (const typed of ['fermer kooperativi', 'Yara Azerbaijan', 'a', 'Aaf Meyvə MMC', 'AAF MEYVƏ MMC']) {
      await clearToasts(p);
      if (width >= 768) await p.locator('main table').getByRole('button', { name: /: Aaf Meyvə MMC$/ }).click();
      else await p.locator('main ul > li').filter({ hasText: 'Aaf Meyvə MMC' }).getByRole('button', { name: 'Redaktə' }).click();
      await wait(p, 600);
      const save = top(p).getByRole('button', { name: 'Yadda saxla' });
      await top(p).getByLabel(/^Ad/).fill(typed);
      await wait(p, 200);
      if (typed === 'a') { show('R «a» save', await btnState(save)); await closeAll(p); continue; }
      await save.click();
      await wait(p, 900);
      show(`R → «${typed}»`, { toasts: await toasts(p), dialogs: await dialogs(p) });
      await closeAll(p);
    }
  });
  await step('N double click', async () => {
    await spa(p, '/registry/customers');
    const before = await rows(p);
    const b0 = posts.length;
    const { name, save } = await openNew(p, 'Yeni müştəri');
    await name.fill('AU Yoxlama F');
    await save.dblclick();
    await wait(p, 200);
    show('N busy during', await btnState(save).catch(() => 'gone'));
    await wait(p, 1200);
    show('N', { posts: posts.slice(b0), rows: `${before} -> ${await rows(p)}`, dialogs: await dialogs(p), toasts: await toasts(p) });
    await closeAll(p);
  });
  await step('A all farms', async () => {
    await p.locator('header button[aria-label^="Bağ seçimi"]').first().click();
    await wait(p, 300);
    await p.getByRole('menuitemradio', { name: /^Bütün bağlar/ }).click();
    await wait(p, 1200);
    for (const path of ['/registry/customers', '/registry/suppliers', '/registry/landowners']) {
      await spa(p, path);
      show(`A ${path} buttons`, await p.locator('main button:visible').allInnerTexts().then((t) => t.filter(Boolean).slice(0, 8)));
    }
  });
} finally {
  await browser.close();
}
