// S3 B11e1 geometry of the count, delete and stale cards on both sides: every text leaf and control relative to the
// card (x, y, w, h, font, colour, padding). Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b11/count-geo.mjs
// proto|app [width] [count|delete|stale]
import { chromium, openApp, openProto, protoNav } from '../a3-pl/gate/h.mjs';
import { finTab } from '../fin-a/lib.mjs';

const side = process.argv[2] ?? 'proto';
const width = Number(process.argv[3] ?? 1280);
const which = process.argv[4] ?? 'count';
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
      out.push(`${e.tagName.toLowerCase()} «${name}» @${Math.round(r.x - cr.x)},${Math.round(r.y - cr.y)} ${Math.round(r.width)}x${Math.round(r.height)} ${s.fontSize}/${s.fontWeight} lh ${s.lineHeight} c ${s.color} pad ${s.padding}`);
    }
    return out;
  }, isProto);

try {
  if (side === 'proto') {
    const p = await openProto(browser, width);
    if (which === 'stale') {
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
    } else {
      await protoNav(p, width, 'Materiallar & Anbar');
      await p.getByRole('button', { name: /^Tara$/ }).first().click();
      await wait(p, 700);
      if (which === 'count') await p.getByRole('button', { name: /^Sayım$/ }).click();
      else {
        const idx = await p.evaluate(() => [...document.querySelectorAll('button[title="Sil (yalnız qəbzsiz növ)"]')].findIndex((b) => { let r = b; for (let i = 0; i < 8 && r; i++) { if (/^dwadsaw/.test(r.innerText ?? '')) return true; r = r.parentElement; } return false; }));
        await p.locator('button[title="Sil (yalnız qəbzsiz növ)"]').nth(idx).click();
      }
      await wait(p);
    }
    console.log((await geo(p, true)).join('\n'));
  } else {
    const p = await openApp(browser, which === 'stale' ? '/finance?tab=opex' : '/materials', width);
    if (which === 'stale') {
      await p.getByRole('button', { name: /MS-002.*ləğv|ləğv.*MS-002/i }).first().click();
      await wait(p);
      await p.getByRole('dialog').last().getByRole('textbox').fill('test ləğv');
      await p.getByRole('dialog').last().getByRole('button', { name: 'Ləğv et' }).click();
      await wait(p, 900);
    } else {
      await p.getByText('Anbarda', { exact: true }).first().waitFor();
      await p.getByRole('button', { name: 'Tara', exact: true }).click();
      await wait(p, 700);
      if (which === 'count') {
        await p.getByRole('button', { name: 'Sayım', exact: true }).click();
        await p.getByTestId('tara-count-system').waitFor();
      } else await p.getByRole('button', { name: 'Sil (yalnız qəbzsiz növ) · Köhnə səbət' }).click();
      await wait(p);
    }
    console.log((await geo(p, false)).join('\n'));
  }
} finally {
  await browser.close();
}
