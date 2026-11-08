// Gate R1 round 2 (registry-party-r1) app side: the round 1 fixes and every control that reads the changed data.
// Header hit area at the four inner corners of each th (G-1), link hover filter (G-9), a new party in the list order
// (G-6, off / AD ↑), the «—» address on the card (G-7), every party picker after creating a customer, a supplier and a
// landowner (finance Gəlir / Məsrəf / Sərmayə, material Alış), the Kassa cards after the link and after a reload (G-10).
// Writes go to the in-page MSW db only. Usage:
// node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs scripts/parity/shell/gate-r1/r2/app-r2.mjs [email]
import { chromium, openApp } from '../../../a3-sz/gate-s1/lib.mjs';

const email = process.argv[2] ?? 'sahib@shoomla.az';
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const T = 'main table:visible';
const labels = (p) => p.locator(`${T} thead th`).allInnerTexts();
const names = (p) => p.locator(`${T} tbody tr td:first-child`).allInnerTexts();
const go = async (p, path) => {
  await p.evaluate((path) => { history.pushState({}, '', path); dispatchEvent(new PopStateEvent('popstate')); }, path);
  await p.waitForTimeout(1000);
};
const pressed = (p) =>
  p.evaluate(() => [...document.querySelectorAll('main button[aria-pressed]')].filter((b) => b.closest('.grid')).map((b) => `${b.getAttribute('aria-pressed') === 'true' ? '*' : ' '}${b.innerText.replace(/\n/g, ' | ')}`));
async function createParty(p, seg, newLabel, fields) {
  await go(p, `/registry/${seg}`);
  await p.getByRole('button', { name: newLabel }).first().click();
  await p.waitForTimeout(400);
  const d = p.locator('[role="dialog"]');
  for (const [label, value] of Object.entries(fields)) await d.getByLabel(new RegExp(`^${label}`)).first().fill(value);
  await d.getByRole('button', { name: 'Əlavə et', exact: true }).click();
  await p.waitForTimeout(1000);
  return { dialogOpen: await d.count(), off: await names(p) };
}
async function pickerOptions(p, path, action, placeholder) {
  await go(p, path);
  await p.getByRole('button', { name: action }).first().click();
  await p.waitForTimeout(800);
  const input = p.locator(`input[placeholder="${placeholder}"]`).first();
  await input.click();
  await p.waitForTimeout(500);
  const opts = await p.locator('[role="listbox"]:visible [role="option"]').allInnerTexts();
  await p.keyboard.press('Escape');
  await p.keyboard.press('Escape');
  await p.waitForTimeout(300);
  if (await p.locator('[role="dialog"]').count()) { await p.keyboard.press('Escape'); await p.waitForTimeout(300); }
  return opts;
}

try {
  const p = await openApp(browser, 1280, email, '/registry/customers');
  await p.locator(`${T} tbody tr`).first().waitFor({ timeout: 15000 });
  await p.waitForTimeout(500);
  show('O0 customers off (seed order)', await names(p));

  // G-1: the four inner corners (2px in) of every labelled th, plus a point 2px under the th.
  const th = p.locator(`${T} thead th`);
  const n = await th.count();
  for (let i = 0; i < n; i++) {
    const b = await th.nth(i).boundingBox();
    const hasBtn = await th.nth(i).locator('button').count();
    const pts = [[b.x + 2, b.y + 2], [b.x + b.width - 2, b.y + b.height - 2], [b.x + b.width - 2, b.y + 2], [b.x + 2, b.y + b.height - 2]];
    const hits = await p.evaluate((pts) => pts.map(([x, y]) => { const e = document.elementFromPoint(x, y); return `${e.tagName}${e.closest('th') ? '' : ' (outside th)'}`; }), pts);
    const below = await p.evaluate(([x, y]) => { const e = document.elementFromPoint(x, y); return `${e.tagName} in ${e.closest('thead') ? 'thead' : e.closest('tbody') ? 'tbody' : '?'}`; }, [b.x + 4, b.y + b.height + 2]);
    const seq = [];
    if (hasBtn) for (const [x, y] of pts) { await p.mouse.click(x, y); await p.waitForTimeout(200); seq.push((await labels(p))[i]); }
    if (hasBtn) { await p.mouse.click(b.x + b.width / 2, b.y + b.height / 2); await p.waitForTimeout(200); seq.push((await labels(p))[i]); await p.mouse.click(b.x + b.width / 2, b.y + b.height / 2); await p.waitForTimeout(200); seq.push((await labels(p))[i]); }
    show(`G1 th ${i}`, { box: `${Math.round(b.width)}x${Math.round(b.height)}`, hits, below, seq });
  }

  // G-9: hover filter on the table link and the detail link.
  const link = p.locator(`${T} tbody button[title^="Kassa"]`).first();
  const filt = () => link.evaluate((e) => getComputedStyle(e).filter);
  const f0 = await filt();
  await link.hover(); await p.waitForTimeout(250);
  show('G9 table link filter', { before: f0, hover: await filt() });
  await p.mouse.move(5, 5);
  await p.locator(`${T} tbody tr`).first().locator('td').first().locator('button').click();
  await p.waitForTimeout(400);
  const dl = p.locator('[role="dialog"] button[title="Kassa & Balanslara keç"]');
  const d0 = await dl.evaluate((e) => getComputedStyle(e).filter);
  await dl.hover(); await p.waitForTimeout(250);
  show('G9 detail link filter', { before: d0, hover: await dl.evaluate((e) => getComputedStyle(e).filter) });
  await p.keyboard.press('Escape'); await p.waitForTimeout(300);

  // G-6: a new customer comes last (off); AD ↑ puts it first; G-7: its address «—».
  show('G6 create customer', await createParty(p, 'customers', 'Yeni müştəri', { Ad: 'Aaa Yoxlama', Ünvan: '—' }));
  await p.locator(`${T} thead th`).nth(0).locator('button').click(); await p.waitForTimeout(250);
  show('G6 AD ↑', { label: (await labels(p))[0], names: await names(p) });
  await p.locator(`${T} thead th`).nth(0).locator('button').click(); await p.waitForTimeout(250);
  await p.locator(`${T} thead th`).nth(0).locator('button').click(); await p.waitForTimeout(250);
  show('G6 off again', { label: (await labels(p))[0], names: await names(p) });
  show('G6 address cell of Aaa Yoxlama', await p.locator(`${T} tbody tr`, { hasText: 'Aaa Yoxlama' }).locator('td').nth(3).innerText());
  await p.setViewportSize({ width: 390, height: 900 }); await p.waitForTimeout(700);
  show('G7 cards 390', await p.locator('main li:visible').evaluateAll((ls) => ls.map((l) => l.innerText.split('\n').slice(0, 3).join(' / '))));
  await p.setViewportSize({ width: 1280, height: 900 }); await p.waitForTimeout(700);

  // Sorted list then create: the new row takes its sorted place.
  await go(p, '/registry/suppliers');
  await p.locator(`${T} thead th`).nth(0).locator('button').click(); await p.waitForTimeout(250);
  show('G6 suppliers create while AD ↑', await createParty(p, 'suppliers', 'Yeni təchizatçı', { Ad: 'Aaa Təchizat' }));
  show('G6 suppliers label after create', (await labels(p))[0]);
  await p.locator(`${T} thead th`).nth(0).locator('button').click(); await p.waitForTimeout(250);
  await p.locator(`${T} thead th`).nth(0).locator('button').click(); await p.waitForTimeout(250);
  show('G6 suppliers off', await names(p));
  show('G6 create landowner', await createParty(p, 'landowners', 'Yeni torpaq sahibi', { Ad: 'Abbas Yoxlama' }));

  // Pickers that list parties.
  show('K Gəlir customer picker', await pickerOptions(p, '/finance?tab=income', 'Yeni gəlir', 'müştəri axtar və ya yeni ad yaz…'));
  show('K Məsrəf party picker', await pickerOptions(p, '/finance?tab=opex', 'Yeni məsrəf', 'təchizatçı axtar və ya yeni ad yaz…'));
  show('K Sərmayə party picker', await pickerOptions(p, '/finance?tab=capex', 'Sərmayə əlavə et', 'təchizatçı axtar və ya yeni ad yaz…'));
  show('K Alış supplier picker', await pickerOptions(p, '/materials', 'Alış', 'təchizatçı axtar və ya yeni ad yaz…'));

  // G-10 + Kassa cards: link, reload, pick, reload.
  await go(p, '/registry/customers');
  await p.locator(`${T} tbody button[title$="Alacaq"]`).first().click();
  await p.waitForTimeout(1500);
  show('L1 after link', { url: p.url(), cards: await pressed(p) });
  await p.reload(); await p.waitForTimeout(2500);
  show('L2 after reload', { url: p.url(), cards: await pressed(p) });
  await p.locator('main .grid button[aria-pressed]').filter({ hasText: 'Verəcək — kənar' }).first().click();
  await p.waitForTimeout(800);
  show('L3 picked Verəcək — kənar', { url: p.url(), cards: await pressed(p) });
  await p.reload(); await p.waitForTimeout(2500);
  show('L4 after reload', { url: p.url(), cards: await pressed(p) });
  await p.goBack(); await p.waitForTimeout(1500);
  show('L5 back', { url: p.url() });
} catch (e) {
  console.log('ERR', e.message.slice(0, 700));
}
await browser.close();
