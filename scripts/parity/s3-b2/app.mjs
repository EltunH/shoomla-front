// S3 B2 in the app (dev server 5173, MSW): the same reads as proto.mjs for the side-by-side check: F-2 salary rows in
// «Verəcəyik — bu gün» and «Təsdiqlə», F-5 the ÖD sum strip, M-5 an ÖD receipt detail with «Bağlı qeyd».
// Usage: node scripts/parity/s3-b2/app.mjs [width] [email]
import { chromium } from '@playwright/test';

const width = Number(process.argv[2] ?? 1280);
const email = process.argv[3] ?? 'sahib@shoomla.az';
const show = (tag, value) => console.log(`${tag}: ${JSON.stringify(value)}`);
const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width, height: 900 } });
const p = await context.newPage();
await p.goto('http://localhost:5173/finance?tab=cash');
await p.getByLabel('E-poçt').fill(email);
await p.getByLabel('Parol').fill('demo1234');
await p.getByRole('button', { name: 'Daxil ol' }).click();
await p.waitForLoadState('networkidle');
await p.waitForTimeout(1200);

const style = (loc) =>
  loc.first().evaluate((e) => {
    const c = getComputedStyle(e);
    const r = e.getBoundingClientRect();
    return { w: Math.round(r.width), h: Math.round(r.height), fs: c.fontSize, fw: c.fontWeight, color: c.color, bg: c.backgroundColor, border: `${c.borderTopWidth} ${c.borderTopColor}`, pad: c.padding, radius: c.borderRadius, gap: c.gap };
  });

// F-2
const rows = await p.evaluate(() =>
  [...document.querySelectorAll('[data-salary-group]')].map((d) => {
    const r = d.getBoundingClientRect();
    const c = getComputedStyle(d);
    const kids = [...d.querySelectorAll('span, button, div')].filter((e) => e.children.length <= 2).map((e) => {
      const k = getComputedStyle(e);
      return `${e.tagName} «${e.innerText.trim().slice(0, 50)}» ${k.fontSize}/${k.fontWeight} ${k.color} bg ${k.backgroundColor} pad ${k.padding} r ${k.borderRadius} h ${Math.round(e.getBoundingClientRect().height)}`;
    });
    return { text: d.innerText.replace(/\n+/g, ' | '), box: [Math.round(r.width), Math.round(r.height)], padding: c.padding, bg: c.backgroundColor, border: `${c.borderTopWidth} ${c.borderTopColor}`, gap: c.gap, kids };
  }),
);
show('F2-1 salary rows', rows);
show('F2-1b total', await p.getByRole('heading', { name: 'Verəcəyik — bu gün' }).locator('..').innerText());
const approve = p.getByRole('button', { name: 'Təsdiqlə' });
show('F2-2 approve count', await approve.count());
if (await approve.count()) {
  show('F2-2 approve style', await style(approve));
  await approve.first().click();
  await p.waitForTimeout(800);
  const dialog = p.getByRole('dialog');
  show('F2-3 salary modal', (await dialog.innerText()).split('\n').filter(Boolean).slice(0, 8));
  await p.keyboard.press('Escape');
  await p.waitForTimeout(400);
  show('F2-3b after Escape open?', await dialog.count());
  if (await dialog.count()) await dialog.getByRole('button', { name: 'Bağla' }).last().click();
  await p.waitForTimeout(300);
}

// F-5
for (const chip of ['ÖD — alınan', 'ÖD — verilən', 'Satış']) {
  await p.getByRole('button', { name: chip, exact: true }).click();
  await p.waitForTimeout(700);
  const strip = p.getByText(/^Cəmi (alınan|verilən):/);
  if (!(await strip.count())) { show(`F5 ${chip} strip`, null); continue; }
  show(`F5 ${chip} strip`, { text: await strip.innerText(), inner: await style(strip), box: await style(strip.locator('..')) });
}

// M-5: the first two ÖD rows of each chip
for (const chip of ['ÖD — alınan', 'ÖD — verilən']) {
  await p.getByRole('button', { name: chip, exact: true }).click();
  await p.waitForTimeout(700);
  const n = Math.min(await p.locator('main tbody tr').count(), 4);
  for (let i = 0; i < n; i++) {
    await p.locator('main tbody tr').nth(i).click();
    await p.waitForTimeout(500);
    const dialog = p.getByRole('dialog');
    if (!(await dialog.count())) continue;
    show(`M5 ${chip} row ${i}`, (await dialog.innerText()).split('\n').map((s) => s.trim()).filter(Boolean));
    await dialog.getByRole('button', { name: 'Bağla' }).last().click();
    await p.waitForTimeout(300);
  }
}
await browser.close();
