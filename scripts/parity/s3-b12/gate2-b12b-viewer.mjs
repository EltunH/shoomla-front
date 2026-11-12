// S3 B12b gate round 2 (G-5 re-check): the Viewer login sezonbaxis@ on /orchards pages a group (rows before / after,
// buttons, toasts), then «Böyük Bağ» «Daha …»; then opens every nav link of the app and prints the page heading, any
// load-error text and console errors, so the new login and its seed can be compared with baxis@ (the other Viewer).
// Usage: node scripts/parity/s3-b12/gate2-b12b-viewer.mjs [width] [login]   defaults: 1280 sezonbaxis
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const login = process.argv[3] ?? 'sezonbaxis';
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const ERR = /Məlumat yüklənmədi|Xəta baş verdi|icazə yoxdur|Something went wrong|403|404/;

const state = (p) =>
  p.evaluate(() => ({
    url: location.pathname,
    rows: document.querySelectorAll('main tr [data-testid="variety-band"]').length +
      [...document.querySelectorAll('main [data-testid="variety-band"]')].filter((b) => !b.closest('tr')).length,
    buttons: [...document.querySelectorAll('main button')].filter((b) => b.offsetParent && /^(Göstər — |Daha \d+ )/.test(b.innerText.trim())).map((b) => b.innerText.trim()),
    toasts: [...document.querySelectorAll('[data-sonner-toast]')].map((t) => t.innerText.replace(/\s+/g, ' ')),
  }));

try {
  const p = await openApp(browser, '/orchards', width, 900, `${login}@shoomla.az`);
  const errors = [];
  p.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 160)));
  p.on('pageerror', (e) => errors.push(`pageerror ${e.message.slice(0, 160)}`));
  await p.waitForTimeout(1500);
  show('orchards', await state(p));
  const more = () => p.locator('main button:visible').filter({ hasText: /^(Göstər — |Daha \d+ )/ });
  if (await more().count()) {
    await more().first().click();
    await p.waitForTimeout(800);
    show('after «Göstər»', await state(p));
  }
  await p.getByRole('button', { name: /Sezon Bağı|Böyük Bağ/ }).first().click();
  await p.waitForTimeout(300);
  await p.getByText('Böyük Bağ', { exact: true }).last().click();
  await p.waitForTimeout(1500);
  show('Böyük Bağ', await state(p));
  if (await more().count()) {
    await more().first().click();
    await p.waitForTimeout(800);
    show('after «Daha»', await state(p));
  }
  // Every nav link (sidebar), each heading and any load error.
  const links = await p.evaluate(() =>
    [...new Set([...document.querySelectorAll('nav a[href^="/"]')].map((a) => a.getAttribute('href')))],
  );
  show('nav links', links);
  for (const href of links) {
    await p.locator(`nav a[href="${href}"]`).first().click().catch(() => {});
    await p.waitForTimeout(1500);
    const info = await p.evaluate((src) => {
      const main = document.querySelector('main');
      const text = main?.innerText ?? '';
      const h = main?.querySelector('h1,h2')?.innerText ?? '';
      const m = text.match(new RegExp(src));
      return { url: location.pathname, h: h.slice(0, 40), error: m ? text.slice(Math.max(0, m.index - 60), m.index + 60).replace(/\s+/g, ' ') : null };
    }, ERR.source);
    show(href, info);
  }
  show('console errors', errors);
} finally {
  await browser.close();
}
