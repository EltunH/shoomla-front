// Gate BG1a round 1, checker C: «Reyestr › Əməliyyatlar» on the app (RC5 + BW8b4 + OA8 + FX3b rows). One page per
// role; client-side navigation keeps the MSW database. Prints rows, the norm input edge set, the toggle, the form,
// the detail, delete, the plan drawer picker after a switch-off; writes with bodies, /v1 >= 400, console errors.
// Usage: node scripts/parity/gates/bg1a/C-tasks-app.mjs [width] [email]
import { chromium, openApp } from '../../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const email = process.argv[3] ?? 'sahib@shoomla.az';
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
try {
  const page = await openApp(browser, '/registry/tasks', width, 900, email);
  const seen = { errors: [], bad: [], writes: [] };
  page.on('console', (m) => m.type() === 'error' && !/401/.test(m.text()) && seen.errors.push(m.text().slice(0, 200)));
  page.on('request', (r) => {
    const u = new URL(r.url());
    if (u.pathname.startsWith('/v1/') && r.method() !== 'GET' && !/auth|preview/.test(u.pathname)) seen.writes.push(`${r.method()} ${u.pathname} ${r.postData() ?? ''}`);
  });
  page.on('response', (r) => r.url().includes('/v1/') && r.status() >= 400 && !/auth\/refresh/.test(r.url()) && seen.bad.push(`${r.status()} ${r.request().method()} ${new URL(r.url()).pathname}`));
  const wait = (ms = 600) => page.waitForTimeout(ms);
  const go = async (to) => { await page.evaluate((p) => { history.pushState({}, '', p); dispatchEvent(new PopStateEvent('popstate')); }, to); await wait(1500); };
  const step = async (tag, fn) => { try { await fn(); } catch (e) { show(`${tag} FAILED`, String(e).split('\n')[0]); await page.keyboard.press('Escape').catch(() => {}); await wait(400); } };
  const toasts = () => page.evaluate(() => [...document.querySelectorAll('[data-toast]')].map((x) => x.innerText.replace(/\n/g, ' ').trim()));
  const rows = () => page.evaluate(() => [...document.querySelectorAll('table tbody tr')].map((tr) => [...tr.querySelectorAll('td')].map((td) => {
    const sw = td.querySelector('[role=switch]'); const inp = td.querySelector('input');
    if (sw) return `switch(${sw.getAttribute('aria-checked')})`;
    if (inp) return `input[${inp.value}|${inp.placeholder}]`;
    return td.innerText.trim().replace(/\n/g, ' ');
  }).join(' | ')));
  const norm = (n) => page.getByRole('textbox', { name: `Norma — adambaşı/gün: ${n}` });
  const writesSince = (i) => seen.writes.slice(i);

  console.log(`== ${email} @${width}`);
  show('h1', await page.locator('h1').first().innerText().catch(() => null));
  show('banner', await page.locator('main').getByText('Norma necə hesablanır').first().evaluate((b) => b.closest('div')?.innerText).catch(() => null));
  show('th', await page.locator('table thead th').allInnerTexts());
  show('rows', await rows());
  show('primary', await page.locator('main').getByRole('button', { name: 'Yeni əməliyyat', exact: true }).count());
  show('page overflow', await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth));
  const writer = (await page.locator('main').getByRole('button', { name: 'Yeni əməliyyat', exact: true }).count()) > 0;

  if (writer) {
    await step('norm edges', async () => {
      const box = norm('Budama');
      for (const v of ['0', '-3', 'abc', '12abc', '.', ',', '1.2.3', '1e3', ' ']) {
        const i = seen.writes.length;
        await box.fill(v); await box.blur(); await wait(500);
        show(`norm «${v}»`, { alerts: await page.getByRole('alert').allInnerTexts(), writes: writesSince(i), value: await box.inputValue() });
        await box.press('Escape').catch(() => {});
      }
      let i = seen.writes.length;
      await box.focus(); await page.keyboard.press('Tab'); await wait(300);
      show('focus+Tab', writesSince(i));
      i = seen.writes.length;
      await box.fill('2,5'); await box.press('Enter'); await wait(1200);
      show('2,5 Enter', { writes: writesSince(i), toasts: await toasts(), value: await norm('Budama').inputValue() });
      i = seen.writes.length;
      await norm('Budama').fill('2,50'); await norm('Budama').blur(); await wait(800);
      show('2,50 same value', writesSince(i));
      i = seen.writes.length;
      await norm('Budama').fill('7'); await norm('Budama').press('Escape'); await wait(300);
      show('Escape restores', { value: await norm('Budama').inputValue(), writes: writesSince(i) });
      i = seen.writes.length;
      await norm('Budama').fill(''); await norm('Budama').blur(); await wait(1000);
      show('clear', { writes: writesSince(i), value: await norm('Budama').inputValue() });
      const big = norm('Budama');
      i = seen.writes.length;
      await big.fill('99999999999'); await big.blur(); await wait(1000);
      show('huge', { writes: writesSince(i), alerts: await page.getByRole('alert').allInnerTexts(), toasts: await toasts() });
    });
    await step('toggle dblclick', async () => {
      const i = seen.writes.length;
      const row = page.locator('table tbody tr').filter({ hasText: 'Ot biçini' });
      await row.getByRole('button', { name: /Tələb olun/ }).dblclick(); await wait(1200);
      show('toggle dbl writes', writesSince(i));
      show('toggle label', await row.getByRole('button', { name: /Tələb olun/ }).innerText());
    });
    await step('form', async () => {
      await page.locator('main').getByRole('button', { name: 'Yeni əməliyyat', exact: true }).click();
      const d = page.getByRole('dialog', { name: 'Yeni əməliyyat növü' });
      await d.waitFor();
      const r = await d.boundingBox();
      show('form box', r && [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)]);
      show('labels', await d.locator('label').allInnerTexts());
      show('unit options', await d.getByLabel(/^Vahid/).locator('option').allInnerTexts());
      show('group options', await d.getByLabel(/^Qrup/).locator('option').allInnerTexts());
      show('material options', await d.getByLabel(/^Material/).locator('option').allInnerTexts());
      const save = d.getByRole('button', { name: 'Əlavə et' });
      for (const v of ['', 'K', ' K ', 'Kö', ' Kö ']) { await d.getByLabel(/^Ad/).fill(v); show(`gate «${v}»`, await save.isEnabled()); }
      await d.getByLabel(/^Vahid/).selectOption({ label: '+ Yeni vahid əlavə et' });
      const nu = d.getByRole('textbox', { name: 'Yeni vahid adı' }); const ns = d.getByRole('textbox', { name: 'Qısaltma' });
      for (const [a, b] of [['', ''], ['b', ''], [' ', 'b'], ['b', 'b']]) { await nu.fill(a); await ns.fill(b); show(`newunit «${a}»/«${b}»`, await save.isEnabled()); }
      // A duplicate with a new unit: the unit is written first (Q495 a).
      await d.getByLabel(/^Ad/).fill('budama'); await nu.fill('bağlama C'); await ns.fill('bğc');
      let i = seen.writes.length;
      await save.click(); await wait(1200);
      show('dup budama + new unit', { writes: writesSince(i), err: await d.locator('[role=alert]').allInnerTexts(), toasts: await toasts(), open: await d.isVisible(), unitNow: await d.getByLabel(/^Vahid/).evaluate((s) => s.selectedOptions[0]?.text) });
      await d.getByLabel(/^Ad/).fill('Ot biçini'); i = seen.writes.length; await save.click(); await wait(1000);
      show('dup exact Ot biçini', { writes: writesSince(i), err: await d.locator('[role=alert]').allInnerTexts() });
      await d.getByLabel(/^Ad/).fill('Ot-biçini'); i = seen.writes.length; await save.click(); await wait(1000);
      show('Ot-biçini', { writes: writesSince(i), err: await d.locator('[role=alert]').allInnerTexts(), similar: await d.getByText(/Oxşar ad/).allInnerTexts() });
      await page.keyboard.press('Escape'); await wait(400);
      show('Escape closes form', !(await d.isVisible().catch(() => false)));
    });
    await step('form norm + observation', async () => {
      await page.locator('main').getByRole('button', { name: 'Yeni əməliyyat', exact: true }).click();
      const d = page.getByRole('dialog', { name: 'Yeni əməliyyat növü' });
      await d.getByLabel(/^Ad/).fill('Gate C obs');
      await d.getByLabel(/^Vahid/).selectOption({ label: 'müşahidə' });
      await d.getByLabel(/^Norma/).fill('abc');
      let i = seen.writes.length;
      await d.getByRole('button', { name: 'Əlavə et' }).click(); await wait(800);
      show('obs + norm abc', { writes: writesSince(i), err: await d.locator('[role=alert]').allInnerTexts() });
      await d.getByLabel(/^Norma/).fill('5');
      i = seen.writes.length;
      await d.getByRole('button', { name: 'Əlavə et' }).click(); await wait(1200);
      show('obs + norm 5', { writes: writesSince(i), toasts: await toasts(), open: await d.isVisible().catch(() => false) });
      show('obs row', (await rows()).filter((x) => x.startsWith('Gate C obs')));
      await page.locator('main').getByRole('button', { name: 'Yeni əməliyyat', exact: true }).click();
      const d2 = page.getByRole('dialog', { name: 'Yeni əməliyyat növü' });
      await d2.getByLabel(/^Ad/).fill('Gate C metr');
      await d2.getByLabel(/^Vahid/).selectOption({ label: 'metr' });
      await d2.getByLabel(/^Qrup/).selectOption({ label: 'Dərman-gübrə' });
      show('dg material options', await d2.getByLabel(/^Material/).locator('option').allInnerTexts());
      await d2.getByLabel(/^Norma/).fill('1,25');
      i = seen.writes.length;
      await d2.getByRole('button', { name: 'Əlavə et' }).dblclick(); await wait(1500);
      show('metr dg 1,25 dblclick', { writes: writesSince(i), toasts: await toasts() });
      show('metr row', (await rows()).filter((x) => x.startsWith('Gate C metr')));
    });
    // The edit / detail / delete / plan picker steps are in C-tasks-app2.mjs.
  } else {
    show('inputs', await page.locator('table input').count());
    show('switches', await page.getByRole('switch').count());
    show('toggle buttons', await page.locator('table tbody').getByRole('button', { name: /Tələb olun/ }).count());
  }
  show('writes', seen.writes);
  show('/v1 >= 400', [...new Set(seen.bad)]);
  show('console errors', seen.errors);
} finally {
  await browser.close();
}
