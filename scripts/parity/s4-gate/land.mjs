// S4 gate: land (RB-10..RB-13). Archive dialog (500, then ok), restore confirm, wizard save + «Razıyam».
// Usage: node scripts/parity/s4-gate/land.mjs [width] [cpu-throttle-rate]
import { failNext, launch, openApp, run, show, throttle } from './lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const rate = Number(process.argv[3] ?? 1);
const browser = await launch();
show('width / cpu rate', [width, rate]);

// RB-10 archive, 500 first.
{
  const page = await openApp(browser, { width, path: '/orchards/f1k2' });
  if (rate > 1) await throttle(page, rate);
  await page.getByRole('button', { name: 'Sil', exact: true }).first().click();
  const dialog = page.getByRole('dialog');
  await failNext(page, 'PATCH');
  await run('RB-10 archive 500', page, dialog.getByRole('button', { name: 'Arxivə göndər' }), {
    mode: 'sync',
    cancel: dialog.getByRole('button', { name: 'İmtina' }),
    dialog,
    name: 'Arxivə göndər',
  });
  await failNext(page, null);
  await run('RB-10 archive ok', page, dialog.getByRole('button', { name: 'Arxivə göndər' }), {
    cancel: dialog.getByRole('button', { name: 'İmtina' }),
    dialog,
    name: 'Arxivə göndər',
  });
  show('RB-10 url', new URL(page.url()).pathname);
  // RB-11 restore from the archive list.
  if (!new URL(page.url()).pathname.endsWith('/orchards')) {
    await page.evaluate(() => {
      window.history.pushState({}, '', '/orchards');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    await page.waitForTimeout(800);
  }
  await page.getByText(/^Arxiv · /).first().click();
  await page.getByRole('button', { name: 'Geri qaytar' }).first().click();
  const ask = page.getByRole('dialog');
  await run('RB-11 restore', page, ask.getByRole('button', { name: 'Geri qaytar' }), {
    mode: 'sync',
    cancel: ask.getByRole('button', { name: 'Ləğv et' }),
    dialog: ask,
    name: 'Geri qaytar',
  });
  await page.context().close();
}

// RB-12 / RB-13 wizard: rows 50 on f1k1 triggers the impact modal (as land.test.tsx).
{
  const page = await openApp(browser, { width, path: '/orchards/f1k1' });
  if (rate > 1) await throttle(page, rate);
  await page.getByRole('button', { name: 'Redaktə', exact: true }).first().click();
  const drawer = page.getByRole('dialog');
  const next = async () => {
    const button = drawer.getByRole('button', { name: 'Növbəti' });
    await button.waitFor();
    await page.waitForFunction(
      () => [...document.querySelectorAll('button')].some((b) => b.textContent.trim() === 'Növbəti' && !b.disabled),
      null,
      { timeout: 8000 },
    );
    await button.click();
    await page.waitForTimeout(500);
  };
  await next();
  const rows = drawer.getByLabel(/^Cərgə sayı/);
  await rows.fill('50');
  await page.waitForTimeout(700);
  await next();
  await next();
  const save = drawer.getByRole('button', { name: 'Yadda saxla' });
  await page.waitForTimeout(800);
  await run('RB-12 wizard save', page, save, {
    cancel: drawer.getByRole('button', { name: 'Ləğv et' }),
    dialog: drawer,
    name: 'Yadda saxla',
  });
  const modal = page.getByRole('dialog', { name: /Dəyişiklik|təsir|impact/i });
  const apply = page.getByRole('button', { name: 'Razıyam — tətbiq et və saxla' });
  show('RB-13 modal present', await apply.count());
  if (await apply.count()) {
    await run('RB-13 apply', page, apply, {
      mode: 'sync',
      cancel: page.getByRole('button', { name: 'Geri qayıt — heç nə dəyişməsin' }),
      dialog: modal,
      name: 'Razıyam — tətbiq et və saxla',
    });
    show('RB-13 dialogs left', await page.getByRole('dialog').count());
  }
  await page.context().close();
}
await browser.close();
