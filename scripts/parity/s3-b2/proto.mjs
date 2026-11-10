// S3 B2 on the prototype (owner data): F-2 the pending salary rows in «Verəcəyik — bu gün» and «Təsdiqlə», F-5 the
// ÖD sum strip under the cashbook kind chips, M-5 an ÖD receipt detail with «Bağlı qeyd».
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b2/proto.mjs [width] [farm] [email]
import { chromium, openFin, modal, show, st, LOGINS } from '../fin-a/lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const farm = process.argv[3] ?? 'Quba Bağı';
const email = LOGINS[process.argv[4] ?? 'sahib'];
const browser = await chromium.launch();
let p = await openFin(browser, width, { tab: 'Kassa', farm, email });
const BOX = ['fontSize', 'fontWeight', 'color', 'backgroundColor', 'borderTopColor', 'borderTopWidth', 'borderRadius', 'padding', 'minHeight', 'gap'];

// F-2: the amber rows (background #fffbeb) of «Verəcəyik — bu gün».
show('F2-0 card head', (await p.locator('main').innerText()).split('\n').filter((l) => /bu gün|maaşları|Maaş ·|təsdiq|Bu gün heç/.test(l)).slice(0, 20));
const salRows = await p.evaluate(() =>
  [...document.querySelectorAll('main div')]
    .filter((d) => getComputedStyle(d).backgroundColor === 'rgb(255, 251, 235)' && /maaşları ·/.test(d.innerText))
    .map((d) => {
      const r = d.getBoundingClientRect();
      const kids = [...d.querySelectorAll('span, button, div')].filter((e) => e.children.length <= 2).map((e) => {
        const c = getComputedStyle(e);
        return `${e.tagName} «${e.innerText.trim().slice(0, 50)}» ${c.fontSize}/${c.fontWeight} ${c.color} bg ${c.backgroundColor} pad ${c.padding} r ${c.borderRadius} h ${Math.round(e.getBoundingClientRect().height)}`;
      });
      const c = getComputedStyle(d);
      return { text: d.innerText.replace(/\n+/g, ' | '), box: [Math.round(r.width), Math.round(r.height)], padding: c.padding, border: `${c.borderTopWidth} ${c.borderTopColor}`, gap: c.gap, kids };
    }),
);
show('F2-1 salary rows', salRows);
show('F2-1b total', await p.evaluate(() => {
  const head = [...document.querySelectorAll('main span')].find((s) => s.textContent.trim() === 'Verəcəyik — bu gün');
  return head?.parentElement?.innerText.replace(/\n/g, ' | ');
}));
const approve = p.getByRole('button', { name: 'Təsdiqlə' });
show('F2-2 approve count', await approve.count());
if (await approve.count()) {
  show('F2-2 approve style', await st(approve.first(), BOX));
  await approve.first().click();
  await p.waitForTimeout(800);
  const m = await modal(p);
  show('F2-3 salary modal', m && { box: m.box, text: m.text.slice(0, 14), inputs: m.inputs.slice(0, 6) });
  await p.keyboard.press('Escape');
  await p.waitForTimeout(300);
  show('F2-3b after Escape open?', Boolean(await modal(p)));
}

// F-5 / M-5 on a fresh page (the salary modal has no plain close button to reuse).
p = await openFin(browser, width, { tab: 'Kassa', farm, email });

// F-5: the cashbook ÖD chips and their sum strip.
for (const chip of ['ÖD — alınan', 'ÖD — verilən', 'Satış']) {
  const c = p.getByText(chip, { exact: true });
  if (!(await c.count())) { show(`F5 ${chip}`, 'chip missing'); continue; }
  await c.first().click();
  await p.waitForTimeout(500);
  const strip = await p.evaluate(() => {
    const el = [...document.querySelectorAll('main div, main span')].find((e) => /^Cəmi (alınan|verilən):/.test(e.innerText.trim()) && e.children.length <= 3);
    if (!el) return null;
    const c = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    const par = getComputedStyle(el.parentElement);
    return { text: el.innerText.trim(), fs: c.fontSize, fw: c.fontWeight, color: c.color, bg: c.backgroundColor, pad: c.padding, radius: c.borderRadius, border: `${c.borderTopWidth} ${c.borderTopColor}`, mt: c.marginTop, w: Math.round(r.width), h: Math.round(r.height), display: c.display, parentDisplay: par.display, svg: !!el.querySelector('svg, i') };
  });
  show(`F5 ${chip} strip`, strip);
  const rows = await p.evaluate(() => [...document.querySelectorAll('main tr.agri-row')].slice(0, 6).map((r) => r.innerText.replace(/\s+/g, ' ')));
  show(`F5 ${chip} rows`, rows);
}

// M-5: open ÖD rows (ÖD — alınan, then verilən) until one shows «Bağlı qeyd».
for (const chip of ['ÖD — alınan', 'ÖD — verilən']) {
  await p.getByText(chip, { exact: true }).first().click();
  await p.waitForTimeout(500);
  const n = Math.min(await p.locator('main tr.agri-row').count(), 12);
  let found = 0;
  for (let i = 0; i < n && found < 2; i++) {
    await p.locator('main tr.agri-row').nth(i).click();
    await p.waitForTimeout(400);
    const m = await modal(p);
    if (m && m.text.some((t) => t === 'Bağlı qeyd')) {
      found++;
      show(`M5 ${chip} row ${i}`, { box: m.box, card: m.card, text: m.text });
    } else if (i === 0) show(`M5 ${chip} row 0 (no link)`, m && m.text);
    await p.getByRole('button', { name: 'Bağla', exact: true }).last().click().catch(() => {});
    await p.waitForTimeout(250);
  }
  show(`M5 ${chip} with Bağlı qeyd`, found);
}
await browser.close();
