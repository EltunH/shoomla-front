// Gate SS1 round 2: find a SearchSelect in the field-work CompleteDialog (round 1 could not open one). Opens each
// «Tamamla» row of /field-work (up to 6) and lists the dialog's comboboxes and buttons. Mock 5173, no save.
// Usage: timeout 280 node scripts/parity/gates/ss/r2-probe-p6.mjs > scripts/parity/gates/ss/out/r2-probe-p6.txt
import { launch } from '../bg5/lock.mjs';

const APP = 'http://localhost:5173';
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const browser = await launch();
try {
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
  await page.goto(`${APP}/login`);
  await page.getByLabel('E-poçt').fill('sahib@shoomla.az');
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 15000 });
  await page.goto(`${APP}/field-work`);
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(800);
  const n = await page.getByRole('button', { name: 'Tamamla' }).count();
  show('Tamamla buttons', n);
  for (let i = 0; i < Math.min(n, 6); i += 1) {
    await page.getByRole('button', { name: 'Tamamla' }).nth(i).click();
    await page.waitForTimeout(800);
    const info = await page.evaluate(() => {
      const d = [...document.querySelectorAll('[role=dialog]')].at(-1);
      if (!d) return null;
      const vis = (e) => e.offsetParent !== null;
      return {
        title: d.querySelector('h2')?.textContent,
        combos: [...d.querySelectorAll('input[role=combobox]')].filter(vis).map((e) => `${e.id}|${e.placeholder}|${e.labels?.[0]?.textContent ?? e.getAttribute('aria-label')}`),
        buttons: [...d.querySelectorAll('button')].filter(vis).map((b) => (b.getAttribute('aria-label') ?? b.textContent).trim().slice(0, 40)),
        radios: [...d.querySelectorAll('[role=radio], input[type=radio]')].filter(vis).map((b) => (b.getAttribute('aria-label') ?? b.parentElement?.textContent ?? '').trim().slice(0, 30)),
      };
    });
    show(`row ${i}`, info);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(400);
    if (await page.getByRole('dialog').count()) {
      await page.getByRole('dialog').last().getByRole('button', { name: 'Bağla', exact: true }).first().click().catch(() => {});
      await page.waitForTimeout(400);
    }
  }
} finally {
  await browser.close();
}
