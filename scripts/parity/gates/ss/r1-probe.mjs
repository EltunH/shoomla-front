// Gate SS1 round 1: two follow-ups of r1-gate.mjs on the mock. (1) P1 expense drawer «Kateqoriya»: Shift+Tab with the
// list open vs closed, and the tabbables before it. (2) P2 payment dialog / P4 transfer dialog: why a mouse pick leaves
// the focus on the dialog card (input remounted? focusout relatedTarget?). No save.
// Usage: timeout 280 node scripts/parity/gates/ss/r1-probe.mjs [width] > out/r1-probe-<width>.txt
import { launch } from '../bg5/lock.mjs';

const APP = 'http://localhost:5173';
const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const browser = await launch();
try {
  const page = await (await browser.newContext({ viewport: { width, height: 900 } })).newPage();
  const wait = (ms = 200) => page.waitForTimeout(ms);
  const focus = () =>
    page.evaluate(() => {
      const a = document.activeElement;
      const i = document.querySelector('[data-gate]');
      return `${a?.tagName}|${(a?.getAttribute('aria-label') ?? a?.labels?.[0]?.textContent ?? a?.textContent ?? '').trim().slice(0, 30)} gateExpanded=${i?.getAttribute('aria-expanded')} gateConnected=${!!i}`;
    });
  await page.goto(`${APP}/login`);
  await page.getByLabel('E-poçt').fill('sahib@shoomla.az');
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 15000 });

  // (1) P1
  await page.goto(`${APP}/finance?tab=opex`);
  await page.waitForLoadState('networkidle');
  await page.getByRole('button', { name: 'Yeni məsrəf' }).first().click();
  const drawer = page.getByRole('dialog').last();
  await drawer.waitFor();
  await wait(600);
  const input = drawer.locator('input[role=combobox]').first();
  await input.evaluate((el) => el.setAttribute('data-gate', '1'));
  show('P1 tabbables before Kateqoriya', await page.evaluate(() => {
    const box = [...document.querySelectorAll('[role=dialog]')].at(-1);
    const all = [...box.querySelectorAll('button, input, select, textarea, [tabindex]')].filter((e) => !e.disabled && e.tabIndex >= 0 && e.getClientRects().length);
    const at = all.indexOf(document.querySelector('[data-gate]'));
    return { at, before: all.slice(Math.max(0, at - 3), at + 2).map((e) => `${e.tagName}|${(e.getAttribute('aria-label') ?? e.labels?.[0]?.textContent ?? e.textContent ?? '').trim().slice(0, 25)}`) };
  }));
  for (const round of ['open', 'closed']) {
    await input.click();
    await wait(200);
    if (round === 'closed') {
      await page.keyboard.press('Escape');
      await wait(150);
    }
    await page.keyboard.press('Shift+Tab');
    await wait(250);
    show(`P1 Shift+Tab list ${round}`, await focus());
  }
  await page.keyboard.press('Escape');
  await wait(300);
  await page.keyboard.press('Escape');
  await wait(300);

  // (2) P2 and P4 mouse pick
  for (const id of ['P2', 'P4']) {
    if (id === 'P2') {
      await page.goto(`${APP}/finance?tab=cash`);
      await page.waitForLoadState('networkidle');
      await page.getByRole('button', { name: /^Verəcək — kənar/ }).first().click();
      await wait(400);
      await page.getByRole('button', { name: 'Ödə — Box Pak MMC' }).first().click();
    } else {
      await page.goto(`${APP}/materials`);
      await page.waitForLoadState('networkidle');
      await page.getByRole('button', { name: /^Topaz 100 EC/ }).first().locator('..').getByRole('button', { name: 'Transfer' }).click();
    }
    const dialog = page.getByRole('dialog').last();
    await dialog.waitFor();
    await wait(600);
    const box = dialog.locator('input[role=combobox]').first();
    await box.evaluate((el) => {
      el.setAttribute('data-gate', '1');
      window.__log = [];
      el.addEventListener('focusout', (e) => window.__log.push(`focusout related=${e.relatedTarget?.tagName ?? 'null'}`));
      document.addEventListener('focusin', (e) => window.__log.push(`focusin ${e.target.tagName}|${(e.target.textContent ?? '').trim().slice(0, 20)}`), true);
    });
    await box.click();
    await wait(200);
    const opt = page.locator('[role=listbox] [role=option]').first();
    const bb = await opt.boundingBox();
    const hit = await page.evaluate(([x, y]) => {
      const e = document.elementFromPoint(x, y);
      return `${e?.tagName} role=${e?.getAttribute('role')} ${(e?.textContent ?? '').trim().slice(0, 25)}`;
    }, [bb.x + bb.width / 2, bb.y + bb.height / 2]);
    show(`${id} option box / hit`, { bb, hit });
    await page.mouse.click(bb.x + bb.width / 2, bb.y + bb.height / 2);
    await wait(300);
    show(`${id} after real mouse pick`, { focus: await focus(), log: await page.evaluate(() => window.__log) });
  }
} finally {
  await browser.close();
}
