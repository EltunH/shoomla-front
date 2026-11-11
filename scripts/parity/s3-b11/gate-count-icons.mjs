// Gate S3 B11e1 (round 1): header icon box and glyph colours of the count and stale cards, and the overlay colour, on
// both sides. Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b11/gate-count-icons.mjs proto|app [width]
import { chromium, openApp, openProto, protoNav } from '../a3-pl/gate/h.mjs';
import { finTab } from '../fin-a/lib.mjs';

const side = process.argv[2] ?? 'proto';
const width = Number(process.argv[3] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const wait = (p, ms = 500) => p.waitForTimeout(ms);
const icon = (p, isProto) =>
  p.evaluate((isProto) => {
    const c = isProto ? [...document.querySelectorAll('div.agri-modal-card')].at(-1) : [...document.querySelectorAll('[role=dialog]')].at(-1);
    const svg = c.querySelector('svg');
    const box = svg.parentElement;
    const b = getComputedStyle(box);
    const r = box.getBoundingClientRect();
    let ov = c.parentElement;
    while (ov && getComputedStyle(ov).position !== 'fixed') ov = ov.parentElement;
    const ovBg = isProto ? getComputedStyle(ov).backgroundColor : [...document.querySelectorAll('*')].map((e) => getComputedStyle(e)).find((s) => s.position === 'fixed' && /rgba\(15, 23, 42/.test(s.backgroundColor))?.backgroundColor;
    return `box ${Math.round(r.width)}x${Math.round(r.height)} bg ${b.backgroundColor} rad ${b.borderRadius} | svg ${Math.round(svg.getBoundingClientRect().width)} c ${getComputedStyle(svg).color} stroke ${getComputedStyle(svg).stroke} | overlay ${ovBg}`;
  }, isProto);

try {
  if (side === 'proto') {
    const p = await openProto(browser, width);
    await protoNav(p, width, 'Materiallar & Anbar');
    await p.getByRole('button', { name: /^Tara$/ }).first().click();
    await wait(p, 700);
    await p.getByRole('button', { name: /^Sayım$/ }).click();
    await wait(p);
    show('count icon', await icon(p, true));
    await p.locator('div.agri-modal-card').last().getByRole('button', { name: /^İmtina$/ }).click();
    await protoNav(p, width, 'Maliyyə');
    await finTab(p, 'Məsrəf');
    await p.locator('input[placeholder^="axtar: tərəf"]').fill('MS-049');
    await wait(p, 600);
    await p.locator('tr', { hasText: 'MS-049' }).locator('button[title="Ləğv et"]').click();
    await wait(p);
    const c = p.locator('div.agri-modal-card').last();
    await c.locator('textarea').fill('test ləğv');
    await c.locator('textarea').dispatchEvent('change');
    await c.getByRole('button').last().click();
    await wait(p, 900);
    show('stale icon', await icon(p, true));
  } else {
    const p = await openApp(browser, '/materials', width);
    await p.getByText('Anbarda', { exact: true }).first().waitFor();
    await p.getByRole('button', { name: 'Tara', exact: true }).click();
    await wait(p, 700);
    await p.getByRole('button', { name: 'Sayım', exact: true }).click();
    await p.getByTestId('tara-count-system').waitFor();
    show('count icon', await icon(p, false));
    await p.getByRole('dialog').last().getByRole('button', { name: 'İmtina' }).click();
    await p.goto(p.url().replace(/\/materials.*$/, '/finance?tab=opex'));
    await p.getByRole('button', { name: /MS-002.*ləğv|ləğv.*MS-002/i }).first().click();
    await wait(p);
    await p.getByRole('dialog').last().getByRole('textbox').fill('test ləğv');
    await p.getByRole('dialog').last().getByRole('button', { name: 'Ləğv et' }).click();
    await wait(p, 900);
    show('stale icon', await icon(p, false));
  }
} finally {
  await browser.close();
}
