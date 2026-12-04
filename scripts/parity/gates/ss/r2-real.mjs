// Gate SS1 round 2: one read-only pass on the real backend (5180) for the G-1 fix (blur close as a transition). ONE
// login, in-app navigation only (BR-02), no typing, no Enter, no save. Places: materials purchase drawer «Təchizatçı»
// and the fuel purchase dialog «Təchizatçı» (Texnika → Yanacaq → «Alış (mədaxil)»). Per place: list open → click a
// plain field; list open → click a second picker (frames with two lists); list open → click the close button.
// Usage: timeout 280 node scripts/parity/gates/ss/r2-real.mjs [width] > scripts/parity/gates/ss/out/r2-real-<width>.txt
import { launch } from '../bg5/lock.mjs';

const APP = 'http://localhost:5180';
const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const browser = await launch();
try {
  const page = await (await browser.newContext({ viewport: { width, height: 900 } })).newPage();
  const bad = [];
  const writes = [];
  page.on('request', (r) => {
    const path = new URL(r.url()).pathname;
    if (r.method() !== 'GET' && path.startsWith('/v1/') && !/auth|preview/.test(path)) writes.push(`${r.method()} ${path}`);
  });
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
      return {
        focus: nm(document.activeElement),
        gate: document.querySelector('[data-gate]')?.getAttribute('aria-expanded') ?? 'gone',
        lists: document.querySelectorAll('[role=listbox]').length,
        dialogs: document.querySelectorAll('[role=dialog]').length,
      };
    });
  const arm = () =>
    page.evaluate(() => {
      const r = { t0: performance.now(), frames: [], down: null, stop: false };
      document.addEventListener('pointerdown', () => (r.down = performance.now() - r.t0), { capture: true, once: true });
      const tick = () => {
        if (r.stop) return;
        r.frames.push([performance.now() - r.t0, document.querySelectorAll('[role=listbox]').length]);
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
      window.__r = r;
    });
  const twoListFrames = () =>
    page.evaluate(() => {
      const r = window.__r;
      r.stop = true;
      return r.frames.filter((f) => r.down !== null && f[0] >= r.down && f[1] >= 2).length;
    });

  const check = async (tag, dialog, gateName, plainLabel, otherName) => {
    const input = dialog.getByRole('combobox', { name: gateName }).first();
    await input.evaluate((el) => el.setAttribute('data-gate', '1'));
    await input.click();
    await wait();
    show(`${tag} list open`, await st());
    await dialog.getByLabel(plainLabel).first().click();
    await wait();
    show(`${tag} -> click plain field`, await st());
    await input.click();
    await wait(300);
    await arm();
    await dialog.getByRole('combobox', { name: otherName }).first().click();
    await wait(600);
    show(`${tag} -> click second picker`, { ...(await st()), twoListFrames: await twoListFrames() });
    await page.keyboard.press('Escape');
    await wait();
    await input.click();
    await wait(300);
    const close = dialog.getByRole('button', { name: /^(Bağla|İmtina)$/ }).first();
    await close.click();
    await wait(600);
    show(`${tag} -> click close (unmount)`, await st());
  };

  await page.goto(`${APP}/login`);
  await page.getByLabel('E-poçt').fill('sahib@shoomla.az');
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 20000 });
  await page.waitForLoadState('networkidle');
  const nav = async (re) => {
    if (width < 1024) await page.getByRole('button', { name: /menyu|menu/i }).first().click();
    await page.getByRole('link', { name: re }).first().click();
    await page.waitForLoadState('networkidle');
    await wait(800);
  };
  try {
    await nav(/^Materiallar & Anbar/);
    await page.getByRole('button', { name: 'Alış', exact: true }).first().click();
    const dialog = page.getByRole('dialog').last();
    await dialog.waitFor({ timeout: 10000 });
    await wait(800);
    await check('R-C', dialog, /^Təchizatçı/, /^Miqdar/, /^Material/);
  } catch (e) {
    show('R-C FAILED', String(e).split('\n')[0].slice(0, 200));
  }
  try {
    await nav(/^Texnika/);
    await page.getByRole('tab', { name: 'Yanacaq' }).first().click();
    await wait(1000);
    await page.locator('main').getByRole('button', { name: 'Alış (mədaxil)', exact: true }).first().click();
    const dialog = page.getByRole('dialog').last();
    await dialog.waitFor({ timeout: 10000 });
    await wait(800);
    await check('R-F', dialog, /^Təchizatçı/, /^Litr/, /^Ödəyən/);
  } catch (e) {
    show('R-F FAILED', String(e).split('\n')[0].slice(0, 200));
  }
  show('writes (non-GET, not auth / preview)', writes);
  if (bad.length) show('errors', [...new Set(bad)]);
} finally {
  await browser.close();
}
