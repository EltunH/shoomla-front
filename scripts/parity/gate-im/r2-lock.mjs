// Gate IM round 2 (G-4): the «Dövr kilidi» open items after an `anb` import within the 30 s stale time (the `gcTime: 0`
// change), open / reopen / another date / lock save, a normal orchard (Şamaxı Bağı) and «Bütün bağlar».
// Usage: node scripts/parity/gate-im/r2-lock.mjs [width]   (writes out/r2/lock-r2-{width}.txt)
import { appModal, chromium, farmSwitch, flush, nav as wideNav, openApp, show, toasts } from './lib.mjs';

const width = Number(process.argv[2] ?? 1280);
// On a phone the sidebar link sits behind «Menyunu aç».
const nav = async (page, name) => {
  if (width < 1000) {
    await page.getByRole('button', { name: 'Menyunu aç' }).click();
    await page.waitForTimeout(500);
  }
  return wideNav(page, name);
};
const browser = await chromium.launch();
const p = await openApp(browser, '/finance', width, 900, 'sahib@shoomla.az');
await p.locator('main h1').first().waitFor();
await p.waitForTimeout(1200);
const errors = [];
p.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
const previews = [];
p.on('request', (r) => { if (/lock-date\/preview/.test(r.url())) previews.push(r.postData()); });
const dlg = () => p.locator('[role="dialog"]').last();
const t0 = Date.now();
const sec = () => Math.round((Date.now() - t0) / 1000);
const open = async () => {
  const b = p.locator('main button', { hasText: /Dövr kilidi|kilid/i }).first();
  if (!(await b.count())) return false;
  await b.click();
  await p.waitForTimeout(800);
  return true;
};
const read = () =>
  p.evaluate(() => {
    const d = [...document.querySelectorAll('[role="dialog"]')].at(-1);
    if (!d) return 'no dialog';
    const lines = d.innerText.split('\n').map((t) => t.trim()).filter(Boolean);
    return { open: lines.filter((t) => /açıq işlər/.test(t)), date: [...d.querySelectorAll('input[type=date]')].map((i) => i.value), lockLine: lines.filter((t) => /bağlı|Kilid|kilid/.test(t)).slice(0, 3) };
  });
const withDate = async (iso) => { await dlg().locator('input[type=date]').first().fill(iso); await p.waitForTimeout(1300); };
try {
  show('L0 open', await open());
  await withDate('2026-12-31');
  show(`L0 2026-12-31 t=${sec()}`, { ...(await read()), previews: previews.length });
  await p.keyboard.press('Escape');
  await p.waitForTimeout(400);
  await open();
  await withDate('2026-12-31');
  show(`L1 reopen same date t=${sec()}`, { ...(await read()), previews: previews.length });
  await p.keyboard.press('Escape');
  await p.waitForTimeout(300);
  // An unpriced opening batch, then the dialog again inside the 30 s stale time.
  await nav(p, 'Materiallar & Anbar');
  await p.getByRole('button', { name: 'İmport', exact: true }).click();
  await p.waitForTimeout(400);
  await dlg().locator('textarea').fill('Material;Miqdar;Qiymət (₼/vahid);Qeyd\nAnker;3,5;;r2 lock');
  await p.waitForTimeout(1200);
  show('A0 anb preview', (await appModal(p)).rows);
  await dlg().getByRole('button', { name: /^Yaz — / }).click();
  await p.waitForTimeout(1300);
  show('A1 saved', await toasts(p));
  await nav(p, 'Maliyyə');
  await open();
  await withDate('2026-12-31');
  show(`L2 after anb import t=${sec()}`, { ...(await read()), previews: previews.length });
  await withDate('2026-01-15');
  show('L3 2026-01-15 (undated batch counted, dated ones not)', await read());
  await withDate('2026-06-30');
  show('L4 2026-06-30', await read());
  await dlg().getByRole('button', { name: 'Saxla', exact: true }).click();
  await p.waitForTimeout(1500);
  show('L5 lock saved', { dialogs: await p.locator('[role="dialog"]').count(), toast: await toasts(p) });
  await open();
  show('L6 reopen after save', await read());
  await withDate('2026-07-31');
  show('L6b move to 2026-07-31', await read());
  await p.keyboard.press('Escape');
  await p.waitForTimeout(400);
  await farmSwitch(p, 'Şamaxı Bağı');
  show('L7 Şamaxı open', await open());
  await withDate('2026-12-31');
  show('L7 Şamaxı 2026-12-31', await read());
  await p.keyboard.press('Escape');
  await p.waitForTimeout(400);
  await farmSwitch(p, 'Bütün bağlar');
  show('L8 Bütün bağlar open', await open());
  if (await p.locator('[role="dialog"]').count()) {
    await withDate('2026-12-31');
    show('L8 Bütün bağlar 2026-12-31', await read());
    await p.keyboard.press('Escape');
  }
  show('ERR', errors);
} catch (error) {
  show('ERROR', String(error).slice(0, 400));
} finally {
  await browser.close();
  flush(`lock-r2-${width}.txt`);
}
