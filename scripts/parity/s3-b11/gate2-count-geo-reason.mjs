// Gate S3 B11e1 (round 2): geometry of «Tara sayımı» with a difference (figure 40 typed, so the «Fərqin səbəbi» field is
// shown) on both sides: every text leaf and control relative to the card, as count-geo.mjs does for the empty card.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b11/gate2-count-geo-reason.mjs proto|app [width]
import { chromium, openApp, openProto, protoNav } from '../a3-pl/gate/h.mjs';

const side = process.argv[2] ?? 'proto';
const width = Number(process.argv[3] ?? 1280);
const browser = await chromium.launch();
const wait = (p, ms = 500) => p.waitForTimeout(ms);
const geo = (p, isProto) =>
  p.evaluate((isProto) => {
    const c = isProto ? [...document.querySelectorAll('div.agri-modal-card')].at(-1) : [...document.querySelectorAll('[role=dialog]')].at(-1);
    if (!c) return null;
    const cr = c.getBoundingClientRect();
    const out = [`card ${Math.round(cr.width)}x${Math.round(cr.height)}`];
    const els = [...c.querySelectorAll('*')].filter((e) => e.offsetParent !== null && (/^(INPUT|SELECT|BUTTON|LABEL)$/.test(e.tagName) || (e.children.length === 0 && e.innerText?.trim()) || e.dataset.testid));
    for (const e of els) {
      if (e.tagName === 'OPTION' || e.closest('select') || (e.closest('label') && e.tagName !== 'LABEL') || (e.closest('button') && e.tagName !== 'BUTTON')) continue;
      const r = e.getBoundingClientRect();
      const s = getComputedStyle(e);
      const name = (e.innerText || e.value || e.placeholder || e.tagName).trim().replace(/\s+/g, ' ').slice(0, 28);
      out.push(`${e.tagName.toLowerCase()} «${name}» @${Math.round(r.x - cr.x)},${Math.round(r.y - cr.y)} ${Math.round(r.width)}x${Math.round(r.height)} ${s.fontSize}/${s.fontWeight} lh ${s.lineHeight} pad ${s.padding}`);
    }
    return out;
  }, isProto);

try {
  if (side === 'proto') {
    const p = await openProto(browser, width);
    await protoNav(p, width, 'Materiallar & Anbar');
    await p.getByRole('button', { name: /^Tara$/ }).first().click();
    await wait(p, 700);
    await p.getByRole('button', { name: /^Sayım$/ }).click();
    await wait(p);
    const i = p.locator('div.agri-modal-card').last().locator('input[type=number]');
    await i.fill('40');
    await i.dispatchEvent('change');
    await wait(p);
    console.log((await geo(p, true)).join('\n'));
  } else {
    const p = await openApp(browser, '/materials', width);
    await p.getByText('Anbarda', { exact: true }).first().waitFor();
    await p.getByRole('button', { name: 'Tara', exact: true }).click();
    await wait(p, 700);
    await p.getByRole('button', { name: 'Sayım', exact: true }).click();
    await p.getByTestId('tara-count-system').waitFor();
    await p.getByRole('dialog').last().getByLabel(/İndi neçə var/).fill('40');
    await wait(p, 1000);
    console.log((await geo(p, false)).join('\n'));
  }
} finally {
  await browser.close();
}
