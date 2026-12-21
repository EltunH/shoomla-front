// LT5 system live check at 1280 / 390: the unit and farm create dialogs open without horizontal overflow; on İcmal and
// Lisenziya each new KPI «i» opens inside the viewport and on top (elementFromPoint of its centre lands in the panel).
// Usage: node scripts/parity/lt/system-dialogs-check.mjs (app on http://localhost:5173, MSW).
import { fileURLToPath } from 'node:url';
import { APP_URL, chromium, openApp } from '../proto.mjs';

const OUT = fileURLToPath(new URL('./out/', import.meta.url));

const facts = (p) =>
  p.evaluate(() => ({
    overflow: document.documentElement.scrollWidth - window.innerWidth,
    vw: innerWidth,
    vh: innerHeight,
    boxes: [...document.querySelectorAll('[role="dialog"]')].map((d) => {
      const r = d.getBoundingClientRect();
      return { x: Math.round(r.x), right: Math.round(r.right), bottom: Math.round(r.bottom) };
    }),
  }));

const onTop = (p) =>
  p.evaluate(() => {
    const tip = [...document.querySelectorAll('[role="dialog"]')].at(-1);
    if (!tip) return 'no panel';
    const r = tip.getBoundingClientRect();
    return tip.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
  });

const browser = await chromium.launch();
try {
  for (const [w, h] of [
    [1280, 1000],
    [390, 844],
  ]) {
    for (const [name, path, openIt] of [
      ['unit-create', '/registry/units', (p) => p.getByRole('button', { name: 'Yeni vahid' }).click()],
      [
        'farm-create',
        '/orchards',
        async (p) => {
          await p.getByRole('button', { name: /^Bağ seçimi|^Bağ/ }).first().click();
          await p.getByRole('menuitem', { name: 'Yeni bağ yarat' }).click();
        },
      ],
    ]) {
      const p = await openApp(browser, path, w, h);
      try {
        await p.waitForTimeout(1500);
        await openIt(p);
        await p.waitForTimeout(800);
        console.log(w, name, JSON.stringify(await facts(p)));
        await p.screenshot({ path: `${OUT}system-dialogs-${name}-${w}.png` });
      } catch (error) {
        console.log(w, name, 'FAILED', String(error).slice(0, 200));
      } finally {
        await p.close();
      }
    }

    const context = await browser.newContext({ viewport: { width: w, height: h } });
    const p = await context.newPage();
    await p.goto(APP_URL + '/platform/login');
    await p.getByLabel(/E-poçt/i).fill('admin@shoomla.az');
    await p.getByLabel(/Şifrə/i).fill('demo1234');
    await p.getByRole('button', { name: /Daxil ol/i }).click();
    await p.getByText('Elçin Rəhimov').first().waitFor({ state: 'attached' });
    for (const [name, path, labels] of [
      ['overview', '/platform', ['Bu ay daxil olan']],
      ['licences', '/platform/licences', ['Bu ay daxil olan', '7 gündə bitən', 'Gecikən']],
    ]) {
      await p.goto(APP_URL + path);
      await p.getByText(labels[0]).first().waitFor();
      await p.waitForTimeout(1000);
      console.log(w, name, 'page', JSON.stringify(await facts(p)));
      for (const label of labels) {
        const button = p
          .locator('span', { hasText: label })
          .first()
          .locator('xpath=..')
          .getByRole('button', { name: 'İzah' });
        await button.scrollIntoViewIfNeeded();
        await button.click();
        await p.waitForTimeout(500);
        console.log(w, name, label, 'tip', JSON.stringify((await facts(p)).boxes.at(-1)), 'on top', await onTop(p));
        await p.screenshot({ path: `${OUT}system-dialogs-${name}-${w}.png` });
        await p.keyboard.press('Escape');
        await p.waitForTimeout(300);
      }
    }
    await context.close();
  }
} finally {
  await browser.close();
}
