// S3 B4 in the app (dev server 5173, MSW): the same reads as proto.mjs — the strip and banner counts and the
// «Yararsız» lines (place, price, qty). Usage: node scripts/parity/s3-b4/app.mjs [width]
import { chromium } from '@playwright/test';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, value) => console.log(`${tag}: ${JSON.stringify(value)}`);
const browser = await chromium.launch();
const p = await (await browser.newContext({ viewport: { width, height: 900 } })).newPage();
await p.goto('http://localhost:5173/materials');
await p.getByLabel('E-poçt').fill('sahib@shoomla.az');
await p.getByLabel('Parol').fill('demo1234');
await p.getByRole('button', { name: 'Daxil ol' }).click();
await p.waitForLoadState('networkidle');
await p.waitForTimeout(1200);
const textOf = (re) =>
  p.evaluate((src) => {
    const re = new RegExp(src);
    const el = [...document.querySelectorAll('span, div, p')].filter((e) => e.offsetParent && re.test(e.innerText.trim()) && e.children.length <= 2).at(-1);
    if (!el) return null;
    const c = getComputedStyle(el);
    return { text: el.innerText.trim().replace(/\n/g, ' | '), fs: c.fontSize, color: c.color };
  }, re.source);
show('M7-1 strip', await textOf(/qiymətli partiya/));
show('M7-2 banner', await textOf(/material qeydinin alış qiyməti yoxdur/));
const section = p.locator('section').filter({ has: p.getByRole('heading', { name: 'Yararsız' }) });
const buttons = section.getByRole('button', { expanded: false });
for (let i = (await buttons.count()) - 1; i >= 0; i--) await buttons.nth(i).click().catch(() => {});
await p.waitForTimeout(500);
show('M8 Yararsız', (await section.innerText()).split(/\r?\n/).filter(Boolean));
await browser.close();
