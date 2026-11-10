// S3 B2 gate (round 1), app side: page overflow and the receipt detail box at a width (default 390), plus the order of
// salary groups under «Bütün bağlar». Usage: node scripts/parity/s3-b2/gate-layout.mjs [width]
import { chromium } from '@playwright/test';

const width = Number(process.argv[2] ?? 390);
const show = (tag, value) => console.log(`${tag}: ${JSON.stringify(value)}`);
const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width, height: 900 } });
const p = await context.newPage();
await p.goto('http://localhost:5173/finance?tab=cash');
await p.getByLabel('E-poçt').fill('sahib@shoomla.az');
await p.getByLabel('Parol').fill('demo1234');
await p.getByRole('button', { name: 'Daxil ol' }).click();
await p.waitForLoadState('networkidle');
await p.waitForTimeout(1200);
const overflow = () => p.evaluate(() => ({ scrollW: document.documentElement.scrollWidth, innerW: innerWidth }));
show('page overflow (Bu gün)', await overflow());
await p.getByRole('button', { name: 'ÖD — alınan', exact: true }).click();
await p.waitForTimeout(800);
show('page overflow (ÖD chip)', await overflow());
await p.getByRole('button', { name: /ÖD-001/ }).first().click();
await p.waitForTimeout(600);
const d = p.getByRole('dialog').last();
show('detail box', await d.evaluate((e) => { const r = e.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), sw: e.scrollWidth, cw: e.clientWidth }; }));
show('detail lines boxes', await d.locator('dl > div').evaluateAll((ds) => ds.map((x) => `${x.innerText.replace(/\n/g, ' = ')} h${Math.round(x.getBoundingClientRect().height)}`)));
await browser.close();
