// A3-PD D1 gate round 1: the header entry when the kept draft no longer fits (another «Bağ» chosen in the drawer), the
// close paths (X, Escape, outside click) and what they keep, the focus on open, a double click on the row «+ Əkmə».
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-pd/gate/entries.mjs [proto|app]
import { chromium, drawerOf, drawerState, openHeaderCreate, openPlantings, pick, show } from '../h.mjs';

const side = process.argv[2] ?? 'proto';
const AGE = 'məs. 1 (0 = qələmə/toxmacar)';
const browser = await chromium.launch();
const brief = (s) => ({
  farm: s.fields['Bağ']?.value,
  kv: s.fields.Kvartal?.value,
  sec: s.fields['Hara əkilib']?.value,
  pr: s.fields['Məhsul']?.value,
  so: s.fields.Sort?.value,
  custom: s.custom?.value,
  date: s.fields['Əkim tarixi']?.value,
  age: s.fields['Ağac yaşı (alınarkən)']?.value,
  life: s.fields['Məhsuldar ömür (il) — istəyə görə']?.value,
});
const open = async (p) => (side === 'app' ? p.getByRole('dialog').count() : p.locator('.agri-drawer-body').count());
const lifeInput = (p) => drawerOf(p, side).getByPlaceholder(/^boşsa/);
try {
  const p = await openPlantings(browser, side);
  await openHeaderCreate(p, side);
  show('E0 focus on open', await p.evaluate(() => {
    const a = document.activeElement;
    return a ? `${a.tagName} ${a.getAttribute('aria-label') ?? a.getAttribute('placeholder') ?? a.innerText?.slice(0, 20) ?? ''}` : null;
  }));
  // E1: age 4, lifespan 30, date 2024-04-01, «Bağ» Şamaxı, cancel; header again on Quba (the draft's farm differs).
  await drawerOf(p, side).getByPlaceholder(AGE).fill('4');
  await lifeInput(p).fill('30');
  await drawerOf(p, side).locator('input[type="date"]').fill('2024-04-01');
  await drawerOf(p, side).locator('select').first().selectOption({ label: 'Şamaxı Bağı' });
  await p.waitForTimeout(600);
  show('E1a after farm Şamaxı', brief(await drawerState(p, side)));
  await drawerOf(p, side).getByRole('button', { name: 'Ləğv et' }).click();
  await p.waitForTimeout(400);
  await openHeaderCreate(p, side);
  show('E1b header on Quba, draft of Şamaxı', brief(await drawerState(p, side)));

  // E2: X keeps the form.
  await pick(p, side, 'sort axtar…', 'Gala');
  await (side === 'app' ? p.getByRole('dialog').getByRole('button', { name: 'Bağla' }) : p.locator('.agri-drawer-head button')).click();
  await p.waitForTimeout(400);
  show('E2a open after X', await open(p));
  await openHeaderCreate(p, side);
  show('E2b reopen after X', brief(await drawerState(p, side)).so);

  // E3: one Escape with no list open.
  await p.keyboard.press('Escape');
  await p.waitForTimeout(400);
  show('E3 open after one Escape (no list)', await open(p));
  if (!(await open(p))) await openHeaderCreate(p, side);

  // E4: a click on the overlay left of the panel (1280).
  await p.mouse.click(100, 450);
  await p.waitForTimeout(400);
  show('E4 open after outside click', await open(p));
  if (await open(p)) await drawerOf(p, side).getByRole('button', { name: 'Ləğv et' }).click();
  await p.waitForTimeout(300);
  await openHeaderCreate(p, side);
  show('E4b reopen', brief(await drawerState(p, side)).so);
  await drawerOf(p, side).getByRole('button', { name: 'Ləğv et' }).click();
  await p.waitForTimeout(300);

  // E5: double click on a row «+ Əkmə» (a parcel with no planting).
  const rowAdd = side === 'app' ? p.getByRole('button', { name: /^\+ Əkmə$/ }) : p.locator('button').filter({ hasText: /^\+ Əkmə$/ });
  show('E5a row «+ Əkmə» buttons', await rowAdd.count());
  if (await rowAdd.count()) {
    await rowAdd.first().dblclick();
    await p.waitForTimeout(700);
    show('E5b drawers after double click', await open(p));
    show('E5c state', brief(await drawerState(p, side)));
    show('E5d panel selected behind', await p.evaluate(() => location.search));
  }
} finally {
  await browser.close();
}
