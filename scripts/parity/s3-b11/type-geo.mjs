// S3 B11e2a geometry of the tara type form on both sides: every text leaf and control relative to the card (x, y, w,
// h, font, colour, padding, border), the save colour and cursor. Quba Bağı, Sahib.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b11/type-geo.mjs proto|app [width] [state]
// state: new (empty) | dup (name «Bim») | similar (name «Anker qutusu») | unit (name «Qutu», «+ Yeni vahid…») |
// price (name «Səbət», init 5) | edit (pencil of Plastik yeşik) | header (the «Tara növü» button itself)
import { chromium, openApp, openProto, protoNav } from '../a3-pl/gate/h.mjs';

const side = process.argv[2] ?? 'proto';
const width = Number(process.argv[3] ?? 1280);
const state = process.argv[4] ?? 'new';
const isProto = side === 'proto';
const browser = await chromium.launch();
const wait = (p, ms = 500) => p.waitForTimeout(ms);
const geo = (p) =>
  p.evaluate((isProto) => {
    const c = isProto
      ? [...document.querySelectorAll('div.agri-modal-card')].at(-1)
      : [...document.querySelectorAll('[role=dialog]')].at(-1);
    if (!c) return ['no card'];
    const cr = c.getBoundingClientRect();
    const out = [`card ${Math.round(cr.width)}x${Math.round(cr.height)}`];
    const els = [...c.querySelectorAll('*')].filter(
      (e) =>
        e.offsetParent !== null &&
        (/^(INPUT|SELECT|BUTTON|LABEL)$/.test(e.tagName) || (e.children.length === 0 && e.innerText?.trim())),
    );
    for (const e of els) {
      if (e.tagName === 'OPTION' || e.closest('select') || (e.closest('label') && e.tagName !== 'LABEL') || (e.closest('button') && e.tagName !== 'BUTTON')) continue;
      const r = e.getBoundingClientRect();
      const s = getComputedStyle(e);
      const name = (e.innerText || e.value || e.placeholder || e.tagName).trim().replace(/\s+/g, ' ').slice(0, 28);
      out.push(
        `${e.tagName.toLowerCase()} «${name}» @${Math.round(r.x - cr.x)},${Math.round(r.y - cr.y)} ${Math.round(r.width)}x${Math.round(r.height)} ${s.fontSize}/${s.fontWeight} c ${s.color} bg ${s.backgroundColor} bd ${s.borderTopColor} pad ${s.padding} ${e.tagName === 'BUTTON' ? s.cursor : ''}`,
      );
    }
    // Boxes with a background (the similar box).
    for (const d of c.querySelectorAll('div')) {
      const s = getComputedStyle(d);
      if (d.offsetParent !== null && s.backgroundColor === 'rgb(255, 251, 235)') {
        const r = d.getBoundingClientRect();
        out.push(`box @${Math.round(r.x - cr.x)},${Math.round(r.y - cr.y)} ${Math.round(r.width)}x${Math.round(r.height)} bd ${s.borderTopColor} rad ${s.borderRadius} pad ${s.padding}`);
      }
    }
    return out;
  }, isProto);

async function typeInto(p, locator, value) {
  await locator.fill(value);
  if (isProto) await locator.dispatchEvent('change');
}

try {
  let p;
  if (isProto) {
    p = await openProto(browser, width);
    await protoNav(p, width, 'Materiallar & Anbar');
    await p.getByRole('button', { name: /^Tara$/ }).first().click();
  } else {
    p = await openApp(browser, '/materials', width);
    await p.getByText('Anbarda', { exact: true }).first().waitFor();
    await p.getByRole('button', { name: 'Tara', exact: true }).click();
  }
  await wait(p, 700);
  const header = p.getByRole('button', { name: /^Tara növü$/ }).first();
  if (state === 'header') {
    const b = await header.boundingBox();
    const s = await header.evaluate((e) => { const c = getComputedStyle(e); return `${c.fontSize}/${c.fontWeight} c ${c.color} bg ${c.backgroundColor} bd ${c.borderTopColor} rad ${c.borderRadius} pad ${c.padding} gap ${c.gap} ${c.cursor}`; });
    console.log(`header ${Math.round(b.width)}x${Math.round(b.height)} ${s}`);
  } else {
    if (state === 'edit') {
      if (isProto) {
        const idx = await p.evaluate(() => [...document.querySelectorAll('button[title="Redaktə"]')].findIndex((b) => { let r = b; for (let i = 0; i < 8 && r; i++) { if (/^Plastik yeşik/.test(r.innerText ?? '')) return true; r = r.parentElement; } return false; }));
        await p.locator('button[title="Redaktə"]').nth(idx).click();
      } else await p.getByRole('button', { name: 'Redaktə · Plastik yeşik' }).click();
    } else await header.click();
    await wait(p);
    const card = isProto ? p.locator('div.agri-modal-card').last() : p.getByRole('dialog').last();
    const name = card.locator('input').first();
    if (state === 'dup') await typeInto(p, name, 'Bim');
    if (state === 'similar') await typeInto(p, name, 'Anker qutusu');
    if (state === 'unit') {
      await typeInto(p, name, 'Qutu');
      await card.locator('select').first().selectOption({ label: '+ Yeni vahid əlavə et…' });
    }
    if (state === 'price') {
      await typeInto(p, name, 'Səbət');
      await typeInto(p, card.locator('input[placeholder="bu bağda indi neçə var"]'), '5');
    }
    await wait(p, 700);
    console.log((await geo(p)).join('\n'));
  }
} finally {
  await browser.close();
}
