// Gate SS1 round 1: a mouse click from a picker whose list is open to another control (P2 payment dialog, P1 expense
// drawer, A machine modal). Logs every focusin, the final focus and both pickers' aria-expanded. Mock, no save.
// Usage: timeout 280 node scripts/parity/gates/ss/r1-probe2.mjs [width] > out/r1-probe2-<width>.txt
import { launch } from '../bg5/lock.mjs';

const APP = 'http://localhost:5173';
const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const browser = await launch();
try {
  const page = await (await browser.newContext({ viewport: { width, height: 900 } })).newPage();
  const wait = (ms = 250) => page.waitForTimeout(ms);
  const name = (e) => `${e?.tagName}|${(e?.getAttribute?.('aria-label') ?? e?.labels?.[0]?.textContent ?? e?.textContent ?? '').trim().slice(0, 24)}`;
  const state = () =>
    page.evaluate(() => {
      const nm = (e) => `${e?.tagName}|${(e?.getAttribute?.('aria-label') ?? e?.labels?.[0]?.textContent ?? e?.textContent ?? '').trim().slice(0, 24)}`;
      const log = window.__log ?? [];
      window.__log = [];
      return {
        focus: nm(document.activeElement),
        expanded: [...document.querySelectorAll('[role=dialog] input[role=combobox]')].map((e) => e.getAttribute('aria-expanded')).join(','),
        log,
      };
    });
  const arm = () =>
    page.evaluate(() => {
      window.__log = [];
      if (window.__armed) return;
      window.__armed = true;
      const nm = (e) => `${e?.tagName}|${(e?.getAttribute?.('aria-label') ?? e?.labels?.[0]?.textContent ?? e?.textContent ?? '').trim().slice(0, 18)}`;
      document.addEventListener('focusin', (e) => window.__log.push(`in ${nm(e.target)}`), true);
    });
  void name;
  await page.goto(`${APP}/login`);
  await page.getByLabel('E-poçt').fill('sahib@shoomla.az');
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 15000 });

  const places = [
    { id: 'P2', route: '/finance?tab=cash', open: async () => { await page.getByRole('button', { name: /^Verəcək — kənar/ }).first().click(); await wait(400); await page.getByRole('button', { name: 'Ödə — Box Pak MMC' }).first().click(); }, plain: /^Məbləğ/ },
    { id: 'P1', route: '/finance?tab=opex', open: () => page.getByRole('button', { name: 'Yeni məsrəf' }).first().click(), plain: /^Tarix/ },
    { id: 'A', route: '/machinery', open: () => page.getByRole('button', { name: 'Özügedən əlavə et' }).first().click(), plain: /^Çiləyici baraban/ },
  ];
  for (const p of places) {
    try {
      await page.goto(`${APP}${p.route}`);
      await page.waitForLoadState('networkidle');
      await wait(500);
      await p.open();
      const dialog = page.getByRole('dialog').last();
      await dialog.waitFor();
      await wait(600);
      await arm();
      const pickers = dialog.locator('input[role=combobox]');
      const first = pickers.first();
      const plain = dialog.getByLabel(p.plain).first();
      // S1: list open, mouse click a plain field.
      await first.click();
      await wait();
      await plain.click();
      await wait();
      show(`${p.id} S1 open picker -> click plain field`, await state());
      if ((await pickers.count()) > 1) {
        const second = pickers.nth(1);
        // S2: list of picker 2 open, click picker 1, then Shift+Tab.
        await second.click();
        await wait();
        await first.click();
        await wait();
        show(`${p.id} S2 open picker2 -> click picker1`, await state());
        await page.keyboard.press('Shift+Tab');
        await wait();
        show(`${p.id} S2 then Shift+Tab`, await state());
        // S3: picker 2 open, click picker 1, pick its first option with the mouse.
        await second.click();
        await wait();
        await first.click();
        await wait();
        await page.locator('[role=listbox] [role=option]').first().click();
        await wait();
        show(`${p.id} S3 open picker2 -> click picker1 -> mouse pick`, await state());
      }
      // S4: plain field focused, click the picker, Tab.
      await plain.click();
      await wait();
      await first.click();
      await wait();
      await page.keyboard.press('Tab');
      await wait();
      show(`${p.id} S4 plain -> click picker -> Tab`, await state());
    } catch (e) {
      show(`${p.id} FAILED`, String(e).split('\n')[0].slice(0, 200));
    }
  }
} finally {
  await browser.close();
}
