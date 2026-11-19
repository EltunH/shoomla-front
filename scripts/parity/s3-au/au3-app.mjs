// S3 group AU slice AU3, app side (docs/inventory/drafts/shell-farm-switcher-au3.md S-1 .. S-10, N-1 .. N-12, B-1 ..
// B-16): the switcher rows (one line, heights), «Yeni bağ yarat» per role (owner Q426 a), the «Yeni bağ» form (gate,
// placeholders, note, «İmtina» resets), a used name, a save from «Bütün bağlar» (selected, Bağlar & Torpaq empty
// state), then every farm-scoped reader on the new orchard (land, Əkmələr, Sahə işləri, Materiallar, Maliyyə,
// Reyestr Tənzimləmələr defaults) and «Bütün bağlar» (land rollup, menu), and the org limit (422 `R-51`, Q425 a) on
// the second new orchard. http://localhost:5173 (MSW mock); one page, client routes only (a reload resets the mock).
// Usage: node scripts/parity/s3-au/au3-app.mjs [width]
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const wait = (p, ms = 500) => p.waitForTimeout(ms);
const step = async (tag, fn) => { try { await fn(); } catch (e) { show(`${tag} FAILED`, String(e).split('\n')[0]); } };
const spa = async (p, path) => {
  await p.evaluate((to) => { history.pushState({}, '', to); dispatchEvent(new PopStateEvent('popstate')); }, path);
  await p.waitForLoadState('networkidle');
  await wait(p, 1300);
};
const toasts = (p) => p.evaluate(() => (document.querySelector('[data-toaster]')?.innerText ?? '').split('\n').map((t) => t.trim()).filter(Boolean));
const trigger = (p) => p.locator('header button[aria-label^="Bağ seçimi"]').first();
const menu = async (p) => {
  await trigger(p).click();
  await wait(p, 400);
  return p.evaluate(() => {
    const m = document.querySelector('[role=menu]');
    if (!m) return null;
    const r = m.getBoundingClientRect();
    return {
      box: `${Math.round(r.width)}x${Math.round(r.height)} at y ${Math.round(r.y)}`,
      rows: [...m.querySelectorAll('[role=menuitemradio], [role=menuitem]')].map((i) => `${i.innerText.replace(/\n/g, ' | ')} :: ${Math.round(i.getBoundingClientRect().height)}h`),
    };
  });
};
const closeMenu = async (p) => { await p.keyboard.press('Escape'); await wait(p, 300); };
const pick = async (p, name) => { await trigger(p).click(); await wait(p, 300); await p.getByRole('menuitemradio', { name: new RegExp(`^${name}`) }).click(); await wait(p, 1300); };
const form = (p) => p.getByRole('dialog', { name: 'Yeni bağ' });
const openForm = async (p) => { await trigger(p).click(); await wait(p, 300); await p.getByRole('menuitem', { name: 'Yeni bağ yarat' }).click(); await wait(p, 600); };
const formState = (p) => form(p).evaluate((d) => {
  const r = d.getBoundingClientRect();
  return {
    box: `${Math.round(r.width)}x${Math.round(r.height)}`,
    text: d.innerText.split('\n').map((t) => t.trim()).filter(Boolean),
    inputs: [...d.querySelectorAll('input')].map((i) => `${i.value}|ph=${i.placeholder}`),
    save: (() => { const b = [...d.querySelectorAll('button')].find((x) => x.innerText.trim() === 'Bağı yarat'); return b && `${b.disabled ? 'disabled' : 'enabled'} ${getComputedStyle(b).backgroundColor}`; })(),
  };
});
const mainLines = (p, n = 14) => p.evaluate((n) => (document.querySelector('main')?.innerText ?? '').split('\n').map((t) => t.trim()).filter(Boolean).slice(0, n), n);

try {
  const p = await openApp(browser, '/orchards', width);
  await p.waitForLoadState('networkidle');
  await wait(p, 1000);
  await step('M menu (Sahib, Quba)', async () => { show('M', await menu(p)); await closeMenu(p); });
  await step('F form', async () => {
    await openForm(p);
    show('F open', await formState(p));
    const name = form(p).getByLabel(/^Bağın adı/);
    for (const v of ['A', ' A ', 'AB', ' A B ']) { await name.fill(v); await wait(p, 150); show(`F name «${v}»`, (await formState(p)).save); }
    await form(p).getByLabel(/^Bölgə/).fill('rayon');
    await form(p).getByRole('button', { name: 'İmtina' }).click();
    await wait(p, 400);
    await openForm(p);
    show('F reopened inputs', (await formState(p)).inputs);
  });
  await step('D used name', async () => {
    await form(p).getByLabel(/^Bağın adı/).fill('quba bağı');
    await form(p).getByRole('button', { name: 'Bağı yarat' }).click();
    await wait(p, 900);
    show('D', { form: (await formState(p)).text, toasts: await toasts(p) });
    await p.keyboard.press('Escape');
    await wait(p, 400);
  });
  await step('S save from «Bütün bağlar»', async () => {
    await pick(p, 'Bütün bağlar');
    await openForm(p);
    let posts = 0;
    const count = (r) => { if (r.method() === 'POST' && /\/v1\/farms$/.test(r.url())) posts += 1; };
    p.on('request', count);
    await form(p).getByLabel(/^Bağın adı/).fill(' AU Xaçmaz Bağı ');
    await form(p).getByLabel(/^Bölgə/).fill(' Xaçmaz rayonu ');
    await form(p).getByRole('button', { name: 'Bağı yarat' }).dblclick();
    await wait(p, 1800);
    p.off('request', count);
    show('S', { posts, toasts: await toasts(p), label: await trigger(p).innerText(), path: new URL(p.url()).pathname, main: await mainLines(p, 8) });
    show('S menu', await menu(p));
    await closeMenu(p);
  });
  for (const [tag, path, n] of [['land', '/orchards', 10], ['plantings', '/plantings', 10], ['field work', '/field-work', 10], ['materials', '/materials', 10], ['finance', '/finance', 12], ['settings', '/registry/config', 30], ['registry customers', '/registry/customers', 10]]) {
    await step(`R ${tag} on the new orchard`, async () => {
      await spa(p, path);
      const lines = await mainLines(p, n);
      show(`R ${tag}`, { lines, errors: lines.filter((t) => /xəta|Xəta|tapılmadı|icazə/i.test(t)) });
    });
  }
  await step('A «Bütün bağlar» land', async () => {
    await pick(p, 'Bütün bağlar');
    await spa(p, '/orchards');
    show('A land', await mainLines(p, 16));
  });
  await step('L limit on the second new orchard', async () => {
    await openForm(p);
    await form(p).getByLabel(/^Bağın adı/).fill('AU İkinci Bağ');
    await form(p).getByRole('button', { name: 'Bağı yarat' }).click();
    await wait(p, 900);
    show('L', { form: (await formState(p)).text, toasts: await toasts(p) });
    await p.keyboard.press('Escape');
    await wait(p, 400);
  });
  for (const email of ['menecer@shoomla.az', 'muhasib@shoomla.az', 'operator@shoomla.az']) {
    await step(`W ${email}`, async () => {
      const q = await openApp(browser, '/orchards', width, 900, email);
      await q.waitForLoadState('networkidle');
      await wait(q, 900);
      show(`W ${email}`, await menu(q));
      await q.context().close();
    });
  }
} finally {
  await browser.close();
}
