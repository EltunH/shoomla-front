// Gate S3 B11e1 (round 2) on the app, G-4: «Sayıma keç» (void of MS-002 → stale card) in Quba Bağı (from the «Anbar»
// and the «Tara» segment) and in «Bütün bağlar»; «Sayım» with no active type (yeni@). Counts every toast element that
// appears (MutationObserver), React console errors / warnings, the card and the Tara segment state. The yeni@ part also
// clicks «Sayım» twice and switches the language after the toast is gone (does the old notice fire again?).
// Usage: node scripts/parity/s3-b11/gate2-count-landing.mjs [width] [part: quba-anbar|quba-tara|all|yeni]
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const parts = process.argv[3] ? [process.argv[3]] : ['quba-anbar', 'quba-tara', 'all', 'yeni'];
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const wait = (p, ms = 500) => p.waitForTimeout(ms);
const dlg = (p) => p.getByRole('dialog').last();
const inApp = (p, path) =>
  p.evaluate((path) => {
    history.pushState({}, '', path);
    dispatchEvent(new PopStateEvent('popstate'));
  }, path);
const watch = (p) => {
  const errs = [];
  p.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') errs.push(`${m.type()} ${m.text().slice(0, 160)}`);
  });
  p.on('pageerror', (e) => errs.push(`pageerror ${e.message.slice(0, 160)}`));
  return errs;
};
// Every toast element added to the page from now on (outside dialogs), with its role and start border colour.
const observe = (p) =>
  p.evaluate(() => {
    window.__toasts = [];
    const seen = new WeakSet();
    const scan = () => {
      for (const e of document.querySelectorAll('[role=status], [role=alert]')) {
        if (seen.has(e) || e.closest('[role=dialog]')) continue;
        const text = e.innerText.replace(/\n+/g, ' ').trim();
        if (text.length < 12) continue;
        seen.add(e);
        const c = getComputedStyle(e);
        window.__toasts.push(`${e.getAttribute('role')} ${text} | start ${c.borderInlineStartColor}`);
      }
    };
    new MutationObserver(scan).observe(document.body, { childList: true, subtree: true, characterData: true });
  });
const toasts = (p) => p.evaluate(() => window.__toasts);
const state = (p) =>
  p.evaluate(() => ({
    url: location.pathname + location.search,
    card: [...document.querySelectorAll('[role=dialog]')].at(-1)?.innerText.split('\n')[0] ?? null,
    tara: [...document.querySelectorAll('button')].find((b) => b.innerText.trim() === 'Tara')?.getAttribute('aria-pressed') ?? null,
  }));
async function setFarm(p, name) {
  await p.getByRole('button', { name: /Quba Bağı|Şamaxı Bağı|Bütün bağlar/ }).first().click();
  await wait(p, 300);
  await p.getByText(name, { exact: true }).last().click();
  await wait(p, 800);
}

try {
  for (const part of parts) {
    if (part === 'yeni') {
      const p = await openApp(browser, '/materials', width, 900, 'yeni@shoomla.az');
      const errs = watch(p);
      await wait(p, 800);
      await p.getByRole('button', { name: 'Tara', exact: true }).click();
      await wait(p, 900);
      await observe(p);
      await p.getByRole('button', { name: 'Sayım', exact: true }).click();
      await wait(p, 1200);
      show('Y1 one click', { toasts: await toasts(p), ...(await state(p)) });
      await p.getByRole('button', { name: 'Sayım', exact: true }).click();
      await wait(p, 1200);
      show('Y2 second click (cumulative)', await toasts(p));
      await wait(p, 7000);
      await p.evaluate(() => (window.__toasts = []));
      await p.getByRole('button', { name: 'Dili dəyiş' }).first().click();
      await wait(p, 1500);
      show('Y3 after language switch (new toasts)', await toasts(p));
      await p.getByRole('button', { name: 'Change language' }).first().click().catch(() => undefined);
      await wait(p, 1500);
      show('Y4 after switching back (new toasts)', await toasts(p));
      show('Y console', errs);
      await p.context().close();
      continue;
    }
    const p = await openApp(browser, '/materials', width);
    const errs = watch(p);
    await wait(p, 800);
    await p.getByRole('button', { name: part === 'quba-tara' ? 'Tara' : 'Anbar', exact: true }).click();
    await wait(p, 600);
    if (part === 'all') await setFarm(p, 'Bütün bağlar');
    await inApp(p, '/finance?tab=opex');
    await p.getByRole('button', { name: /MS-002.*ləğv|ləğv.*MS-002/i }).first().waitFor();
    await p.getByRole('button', { name: /MS-002.*ləğv|ləğv.*MS-002/i }).first().click();
    await wait(p);
    await dlg(p).getByRole('textbox').fill('test ləğv');
    await dlg(p).getByRole('button', { name: 'Ləğv et' }).click();
    await wait(p, 900);
    await wait(p, 6500); // let the void toast go
    await observe(p);
    errs.length = 0;
    await dlg(p).getByRole('button', { name: 'Sayıma keç' }).click();
    await wait(p, 2500);
    show(`${part} landing`, { toasts: await toasts(p), ...(await state(p)) });
    if (part !== 'all') {
      // Back must not reopen the count.
      await dlg(p).getByRole('button', { name: 'İmtina' }).click();
      await wait(p, 400);
      await p.goBack();
      await wait(p, 800);
      await p.goForward();
      await wait(p, 1200);
      show(`${part} back + forward`, await state(p));
    } else {
      // The «Əvvəl bağ seçin» notice must not come back on a language switch.
      await wait(p, 7000);
      await p.evaluate(() => (window.__toasts = []));
      await p.getByRole('button', { name: 'Dili dəyiş' }).first().click();
      await wait(p, 1500);
      show('all after language switch (new toasts)', await toasts(p));
    }
    show(`${part} console`, errs);
    await p.context().close();
  }
} finally {
  await browser.close();
}
