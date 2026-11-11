// Gate S3 B11b round 2, app side: the filters in the session store (G-4) next to the Anbar tab's controls, a module
// round trip, a reload, a sign-out and sign-in as another user; focus after «Bağla» on both modals (G-16); the party
// row at 390 (G-1: does the sub keep its text?) and the location header at 390.
// Usage: node scripts/parity/s3-b11/gate-balance-r2-app.mjs [flow|390]
import { APP_URL, chromium, openApp } from '../proto.mjs';

const mode = process.argv[2] ?? 'flow';
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const wait = (p, ms = 400) => p.waitForTimeout(ms);
const browser = await chromium.launch();
const width = mode === '390' ? 390 : 1280;
const p = await openApp(browser, '/materials', width, 900, 'sahib@shoomla.az');
await wait(p, 1200);

const card = () => p.locator('section', { has: p.getByRole('heading', { name: 'Balans — kimdə nə var' }) });
const types = () => p.locator('section', { has: p.getByRole('heading', { name: /^Tara növləri/ }) });
const tab = (name) => p.getByRole('button', { name, exact: true }).click().then(() => wait(p, 1200));
async function setFarm(name) {
  await p.locator('button[aria-label^="Bağ seçimi:"]:visible').first().click();
  await wait(p, 300);
  await p.getByRole('menuitemradio', { name: new RegExp(`^${name}`) }).click();
  await wait(p, 1200);
}
const tara = async () => {
  if (!(await card().count())) return { block: 'none', main: (await p.locator('main').innerText()).slice(0, 120) };
  return card().evaluate((sec) => {
    const sel = sec.querySelector('select');
    const inp = sec.querySelector('input');
    return {
      q: inp?.value,
      sel: sel && [sel.value, sel.selectedIndex, sel.selectedOptions[0]?.text ?? '(none)'],
      rows: [...sec.querySelectorAll('li > button')].map((b) => b.innerText.replace(/\n+/g, ' | ')),
      noMatch: [...sec.querySelectorAll('p')].some((e) => e.innerText.trim() === 'Axtarışa/filtrə uyğun yer tapılmadı.'),
    };
  });
};
const anbar = () =>
  p.evaluate(() => ({
    pressed: [...document.querySelectorAll('main button[aria-pressed="true"]')].map((b) => b.innerText.split('\n')[0]),
    search: document.querySelector('input[aria-label="Materiallarda axtar"]')?.value ?? '(no input)',
  }));
const focus = () => p.evaluate(() => `${document.activeElement?.tagName} ${(document.activeElement?.getAttribute('aria-label') ?? document.activeElement?.innerText ?? '').replace(/\n+/g, ' | ').slice(0, 40)}`);

if (mode === 'flow') {
  // 1. The Anbar controls first: a category card and the search.
  show('A0 Anbar start', await anbar());
  await p.locator('main button[aria-pressed="false"]').nth(2).click();
  await wait(p);
  await p.getByLabel('Materiallarda axtar').fill('a');
  await wait(p);
  show('A1 Anbar after category + «a»', await anbar());
  // 2. Tara: the Anbar search does not leak into the place search; set Bim + «a».
  await tab('Tara');
  show('T0 Tara on entry', await tara());
  const sel = card().locator('select');
  const bim = await sel.evaluate((s) => [...s.options].find((o) => o.text === 'Bim')?.value);
  await sel.selectOption(bim);
  await card().getByRole('textbox').fill('a');
  await wait(p);
  show('T1 Bim + «a»', await tara());
  // 3. Tab round trip.
  await tab('Anbar');
  show('A2 Anbar after Tara', await anbar());
  await p.getByLabel('Materiallarda axtar').fill('');
  await wait(p);
  show('A3 Anbar search cleared', await anbar());
  await tab('Tara');
  show('T2 Tara after Anbar', await tara());
  // 4. Farm switches.
  for (const farm of ['Şamaxı Bağı', 'Bütün bağlar', 'Quba Bağı']) {
    await setFarm(farm);
    show(`T3 after ${farm}`, await tara());
  }
  // On Şamaxı Bağı the kept Bim of Quba Bağı: open a row anyway? (no rows) - check the detail's right with a kept type
  // on Quba Bağı instead.
  await card().locator('li > button').first().click();
  await wait(p);
  show('T4 detail right with Bim kept', (await p.getByRole('dialog').innerText()).split('\n').slice(0, 4));
  await p.getByRole('dialog').getByRole('button', { name: 'Bağla' }).click();
  await wait(p);
  show('T4 focus after Bağla', await focus());
  // 5. Another module and back.
  await p.getByRole('link', { name: /^Bağlar/ }).first().click();
  await wait(p, 1000);
  show('M0 url', p.url());
  await p.getByRole('link', { name: /^Materiallar/ }).first().click();
  await wait(p, 1500);
  show('M1 back on /materials', { tab: await p.locator('button[aria-pressed="true"]', { hasText: /^(Anbar|Tara)$/ }).innerText().catch(() => '?'), tara: await tara(), anbar: await anbar() });
  // 6. Reload.
  await p.reload();
  await wait(p, 2500);
  show('R0 after reload tab', await p.locator('button[aria-pressed="true"]', { hasText: /^(Anbar|Tara)$/ }).innerText().catch(() => '?'));
  show('R0 anbar', await anbar());
  await tab('Tara');
  show('R1 tara after reload', await tara());
  // 7. Filters set, then sign-out and sign-in as another user.
  await card().locator('select').selectOption({ index: 1 });
  await card().getByRole('textbox').fill('b');
  await wait(p);
  show('S0 before sign-out', await tara());
  await p.getByRole('button', { name: 'Çıxış' }).first().click();
  await wait(p, 1500);
  show('S1 url after sign-out', p.url());
  await p.goto(APP_URL + '/materials');
  await p.getByLabel('E-poçt').fill('menecer@shoomla.az');
  await p.getByLabel('Parol').fill('demo1234');
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForLoadState('networkidle');
  await wait(p, 1500);
  show('S2 menecer url / tab', [p.url(), await p.locator('button[aria-pressed="true"]', { hasText: /^(Anbar|Tara)$/ }).innerText().catch(() => '?')]);
  show('S2 menecer anbar', await anbar());
  await tab('Tara');
  show('S3 menecer tara', await tara());
  // 8. «harada nə qədər» focus back to the type row; keyboard path on the location detail.
  const tr = types().locator('li > button').first();
  await tr.click();
  await wait(p, 700);
  show('F0 harada open', await p.getByRole('dialog').count());
  await p.getByRole('dialog').getByRole('button', { name: 'Bağla' }).click();
  await wait(p);
  show('F0 focus after harada Bağla', await focus());
  await card().getByRole('textbox').focus();
  await p.keyboard.press('Tab');
  await p.keyboard.press('Enter');
  await wait(p, 500);
  show('F1 keyboard open', await p.getByRole('dialog').count());
  show('F1 focus inside', await focus());
  await p.getByRole('dialog').getByRole('button', { name: 'Bağla' }).focus();
  await p.keyboard.press('Enter');
  await wait(p);
  show('F1 focus after keyboard Bağla', await focus());
}

if (mode === '390') {
  await tab('Tara');
  show('N0 rows 390', await card().locator('li > button').evaluateAll((all) =>
    all.map((b) => {
      const r = b.getBoundingClientRect();
      const spans = [...b.querySelectorAll('span')].filter((s) => s.children.length === 0 && s.innerText.trim());
      return {
        row: `${Math.round(r.width)}x${Math.round(r.height)}`,
        leafs: spans.map((s) => {
          const c = getComputedStyle(s);
          const x = s.getBoundingClientRect();
          return `${s.innerText} | ${Math.round(x.x)},${Math.round(x.y)} ${Math.round(x.width)}x${Math.round(x.height)} scroll ${s.scrollWidth}/${s.clientWidth} ${c.textOverflow} ${c.whiteSpace}`;
        }),
      };
    }),
  ));
  for (const i of [1, 2]) {
    await card().locator('li > button').nth(i).click();
    await wait(p, 500);
    show(`N1 detail ${i} header`, await p.getByRole('dialog').evaluate((d) =>
      [...d.querySelectorAll('h2 span, h2, p, span')].filter((e) => e.children.length === 0 && e.innerText.trim()).slice(0, 5).map((e) => {
        const x = e.getBoundingClientRect();
        return `${e.innerText} | ${Math.round(x.x)},${Math.round(x.y)} ${Math.round(x.width)}x${Math.round(x.height)} scroll ${e.scrollWidth}/${e.clientWidth}`;
      }),
    ));
    await p.getByRole('dialog').getByRole('button', { name: 'Bağla' }).click();
    await wait(p);
  }
  show('N2 scrollWidth', await p.evaluate(() => [document.documentElement.scrollWidth, innerWidth]));
}
await browser.close();
