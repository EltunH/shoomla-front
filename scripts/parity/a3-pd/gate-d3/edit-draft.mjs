// A3-PD D3 gate round 1: «Redaktə» opens the ranges with every toggle off; an override on edit splits the planting on
// save; the create draft keeps ranges with their overrides (OQ-30 a). Both sides.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-pd/gate-d3/edit-draft.mjs [proto|app] [width]
import { chromium, openHeaderCreate, openPlantings, pick } from '../h.mjs';
import { clickBtn, d, fill, show, state } from './g.mjs';

const side = process.argv[2] ?? 'proto';
const width = Number(process.argv[3] ?? 1280);
const browser = await chromium.launch();
const cancel = async (p) => {
  await d(p, side).getByRole('button', { name: 'Ləğv et', exact: true }).last().click();
  await p.waitForTimeout(500);
};
try {
  const p = await openPlantings(browser, side, width);
  const calls = [];
  p.on('request', (r) => {
    if (/\/v1\/plantings\/[^/]+$/.test(new URL(r.url()).pathname) && r.method() === 'PATCH') calls.push(r);
  });
  // Draft: two ranges, one with an override; cancel; open again.
  await openHeaderCreate(p, side);
  if (side === 'app') await pick(p, side, 'sort axtar…', 'Golden');
  await fill(p, side, 0, '1', '3', '');
  await clickBtn(p, side, /İnterval əlavə et/);
  await fill(p, side, 1, '6', '7', '4');
  await clickBtn(p, side, /sort\/tarix fərqləndir/, 1);
  await d(p, side).getByPlaceholder('yaş').first().fill('2');
  await d(p, side).locator('input[type=date]').first().fill('2024-04-01');
  await p.waitForTimeout(600);
  show('D1 before cancel', await state(p, side));
  await cancel(p);
  await openHeaderCreate(p, side);
  show('D2 header again', await state(p, side));
  await cancel(p);

  // Edit: the Golden planting of «1-ci kvartal».
  const row =
    side === 'app'
      ? p.getByRole('button', { name: /1-ci kvartal/ }).first()
      : p.locator('[data-screen-label="Kvartallar"] .agri-row').filter({ hasText: '1-ci kvartal' }).first();
  await row.click();
  await p.waitForTimeout(600);
  const card =
    side === 'app'
      ? p.getByRole('region').getByRole('button', { name: /Golden/ }).first()
      : p.locator('[data-screen-label="Kvartal detalı"] .agri-row').filter({ hasText: 'Golden' }).first();
  await card.click();
  await p.waitForTimeout(400);
  // The prototype keeps a card expanded across opens: a click may close it, a second one opens it again.
  const redakte = side === 'app' ? p.getByRole('button', { name: 'Redaktə' }) : card.locator('xpath=..').getByRole('button', { name: 'Redaktə' });
  if (!(await redakte.first().isVisible().catch(() => false))) {
    await card.click();
    await p.waitForTimeout(400);
  }
  await redakte.first().click();
  await p.waitForTimeout(1200);
  show('E1 edit open', await state(p, side));
  // Range 3 (21-29) gets Fuji.
  await clickBtn(p, side, /sort\/tarix fərqləndir/, 2);
  await d(p, side).getByPlaceholder('sort axtar…').nth(1).click();
  await p.waitForTimeout(300);
  const opt = side === 'app' ? p.locator('[role=listbox] [role=option]').filter({ hasText: /^Fuji$/ }) : p.locator('[data-selbox] > div > div:visible').filter({ hasText: /^Fuji$/ });
  await opt.first().click();
  await p.waitForTimeout(1000);
  show('E2 edit, range 3 Fuji', await state(p, side));
  const before = side === 'proto' ? await p.evaluate(() => JSON.parse(localStorage.getItem('agriUserData.v1') || '{}').userEkmeler?.map((e) => e.id) ?? []) : [];
  await p.getByRole('button', { name: /^Yadda saxla$/ }).click();
  await p.waitForTimeout(1800);
  show('E3 drawer open after save', await d(p, side).isVisible().catch(() => false));
  if (side === 'proto') {
    show('E3 records', await p.evaluate((before) => (JSON.parse(localStorage.getItem('agriUserData.v1') || '{}').userEkmeler ?? []).filter((e) => e.kvartalId === 'f1k1').map((e) => `${e.id}${before.includes(e.id) ? '' : '(new)'} ${e.sort} ${JSON.stringify(e.rowRanges)} ${e.plantDateIso}`), before));
  } else {
    for (const r of calls) {
      const res = await r.response();
      show('E3 PATCH', `${r.url().split('/v1')[1]} ${res?.status()} ${r.postData()} -> ${(await res?.text())?.slice(0, 200)}`);
    }
    show('E3 alerts', await d(p, side).evaluate((el) => [...el.querySelectorAll('[role=alert]')].map((x) => x.innerText)).catch(() => 'closed'));
    // The panel after the save: the cards of «1-ci kvartal».
    await p.waitForTimeout(800);
    show('E4 panel cards', await p.getByRole('region').first().innerText().then((t) => t.replace(/\s+/g, ' ').slice(0, 900)).catch((e) => String(e)));
  }
} finally {
  await browser.close();
}
