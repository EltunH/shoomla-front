// S3 B9a app side: Materiallar › Anbar «Sahədə işlək» card and group, as `proto.mjs` of this folder.
// Usage: node scripts/parity/s3-b9/app.mjs [width] [email]
import { chromium, login, show } from '../s3-b4/gate-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const email = process.argv[3] ?? 'sahib@shoomla.az';
const browser = await chromium.launch();
try {
  const p = await login(browser, { width, email, path: '/materials' });
  await p.getByRole('heading', { name: 'Sahədə işlək' }).waitFor();
  await p.waitForTimeout(800);
  const card = p.getByRole('button', { name: /Sahədə işlək/ }).first();
  show('S0 card', await card.evaluate((b) => { const c = getComputedStyle(b); return `${b.innerText.replace(/\s+/g, ' ')} | ${Math.round(b.getBoundingClientRect().width)}x${Math.round(b.getBoundingClientRect().height)} ${c.cursor}`; }));
  const sec = p.getByRole('heading', { name: 'Sahədə işlək' }).locator('xpath=ancestor::section[1]');
  show('G0 group', (await sec.innerText()).split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 30));
  const rows = sec.getByRole('button', { expanded: false });
  for (let i = 0; i < Math.min(3, await rows.count()); i++) await rows.nth(0).click();
  show('G1 opened', (await sec.innerText()).split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 40));
  show('G2 categories', await p.evaluate(() => [...document.querySelectorAll('button')].filter((b) => /qeyd ·/.test(b.innerText)).map((b) => b.innerText.replace(/\s+/g, ' '))));
  show('G3 scroll', await p.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]));
} finally {
  await browser.close();
}
