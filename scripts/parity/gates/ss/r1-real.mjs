// Gate SS1 round 1: one read-only pass on the real backend (5180): materials purchase drawer «Təchizatçı». ONE login,
// in-app navigation only (BR-02), no Enter, no save. Usage:
// timeout 280 node scripts/parity/gates/ss/r1-real.mjs [width] > out/r1-real-<width>.txt
import { launch } from '../bg5/lock.mjs';

const APP = 'http://localhost:5180';
const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const browser = await launch();
try {
  const page = await (await browser.newContext({ viewport: { width, height: 900 } })).newPage();
  const bad = [];
  page.on('response', (r) => {
    if (r.status() >= 400 && new URL(r.url()).pathname.startsWith('/v1/')) bad.push(`${r.status()} ${r.request().method()} ${new URL(r.url()).pathname}`);
  });
  page.on('console', (m) => {
    if (m.type() === 'error' || /contract|zod/i.test(m.text())) bad.push(m.text().split('\n')[0].slice(0, 160));
  });
  const wait = (ms = 250) => page.waitForTimeout(ms);
  const st = () =>
    page.evaluate(() => {
      const nm = (e) => `${e?.tagName}|${(e?.getAttribute?.('aria-label') ?? e?.labels?.[0]?.textContent ?? e?.textContent ?? '').trim().slice(0, 26)}`;
      const i = document.querySelector('[data-gate]');
      const ad = i?.getAttribute('aria-activedescendant');
      return {
        focus: nm(document.activeElement),
        expanded: i?.getAttribute('aria-expanded'),
        options: i ? document.getElementById(i.getAttribute('aria-controls'))?.querySelectorAll('[role=option]').length ?? 0 : null,
        marked: ad ? nm(document.getElementById(ad)) : null,
        dialogs: document.querySelectorAll('[role=dialog]').length,
      };
    });
  await page.goto(`${APP}/login`);
  await page.getByLabel('E-poçt').fill('sahib@shoomla.az');
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 20000 });
  await page.waitForLoadState('networkidle');
  if (width < 1024) await page.getByRole('button', { name: /menyu|menu/i }).first().click();
  await page.getByRole('link', { name: /^Materiallar & Anbar/ }).first().click();
  await page.waitForLoadState('networkidle');
  await wait(800);
  await page.getByRole('button', { name: 'Alış', exact: true }).first().click();
  const dialog = page.getByRole('dialog').last();
  await dialog.waitFor({ timeout: 10000 });
  await wait(800);
  const input = dialog.getByRole('combobox', { name: /^Təchizatçı/ }).first();
  await input.evaluate((el) => el.setAttribute('data-gate', '1'));
  await input.click();
  await wait();
  show('R K1 click', await st());
  await page.keyboard.press('Tab');
  await wait();
  show('R K8 Tab list open', await st());
  await input.click();
  await wait();
  await page.keyboard.press('Shift+Tab');
  await wait();
  show('R K11 Shift+Tab list open', await st());
  await input.click();
  await wait();
  for (let i = 0; i < 60; i += 1) await page.keyboard.press('ArrowDown');
  await wait();
  show('R K5 ArrowDown to end', await st());
  await page.keyboard.press('Escape');
  await wait();
  show('R K7 Escape', await st());
  await input.click();
  await input.fill('zzq');
  await wait(400);
  await page.keyboard.press('Tab');
  await wait();
  show('R K9 Tab with text', { ...(await st()), value: await input.inputValue() });
  await input.click();
  await wait();
  await dialog.getByLabel(/^Tarix/).first().click();
  await wait();
  show('R S1 list open -> mouse click «Tarix»', await st());
  if (bad.length) show('errors', [...new Set(bad)]);
} finally {
  await browser.close();
}
