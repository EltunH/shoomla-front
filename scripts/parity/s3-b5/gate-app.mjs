// S3 B5 gate round 1, app side: kind switch with a real sort kept, quantity edge set, farm change, failed preview, the
// R-53 path (POST body rewritten to a person without the kassa-in permission), double-click save, Escape / outside
// click, every role, «Bütün bağlar», yeni@ empty farm, measured styles.
// Usage: node scripts/parity/s3-b5/gate-app.mjs [width] [kind|edge|farm|fail|r53|dbl|esc|roles|all|style]
import {
  chromium, show, login, gate, hits, sent, pickFarm, openDrawer, options, pick, watched,
} from './gate-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const on = (k) => part === 'all' || part === k;
const browser = await chromium.launch();
const SORT = /^Məhsul & sort/;
const qtyOf = (d) => d.getByRole('textbox', { name: /^Miqdar/ });
const priceOf = (d) => d.getByRole('textbox', { name: /^Qiymət/ });
const saveOf = (d) => d.page().getByRole('button', { name: 'Gəliri qeyd et' });
const saveState = (d) =>
  saveOf(d).evaluate((b) => ({ disabled: b.disabled, busy: b.getAttribute('aria-busy'), text: b.innerText.trim() }));

try {
  if (on('kind')) {
    const p = await login(browser, { width });
    const d = await openDrawer(p);
    await pick(p, d, SORT, 'Golden');
    await qtyOf(d).fill('99999');
    await priceOf(d).fill('1');
    await p.waitForTimeout(1200);
    show('K1 Golden 99999 sale', await watched(d));
    await d.getByRole('button', { name: 'Xidmət / Digər gəlir' }).click();
    await p.waitForTimeout(1200);
    show('K2 other kind, Golden + qty kept', await watched(d));
    await d.getByRole('button', { name: 'Məhsul satışı' }).click();
    await p.waitForTimeout(1200);
    show('K3 back to sale', { lines: await watched(d), qty: await qtyOf(d).inputValue() });
    await p.context().close();
  }

  if (on('edge')) {
    const p = await login(browser, { width });
    const d = await openDrawer(p);
    await pick(p, d, SORT, 'Golden');
    await priceOf(d).fill('1');
    // Tab through the quantity without typing.
    await qtyOf(d).focus();
    await p.keyboard.press('Tab');
    await p.waitForTimeout(900);
    show('E0 Tab without typing', await watched(d));
    for (const q of ['', '0', '2.5', '2,5', '1300', '1300', 'abc', '-5', '99999999', '1301']) {
      await qtyOf(d).fill(q);
      await p.waitForTimeout(1100);
      show(`E qty «${q}»`, { lines: await watched(d), save: await saveState(d) });
    }
    await p.context().close();
  }

  if (on('farm')) {
    const p = await login(browser, { width });
    const d = await openDrawer(p);
    await pick(p, d, SORT, 'Golden');
    await qtyOf(d).fill('99999');
    await priceOf(d).fill('1');
    await pick(p, d, /^Qəbul edən/, 'Elşən');
    await p.waitForTimeout(900);
    show('F0 Quba Golden + receiver', {
      lines: await watched(d),
      receiver: await d.getByRole('combobox', { name: /^Qəbul edən/ }).inputValue(),
    });
    await d.getByLabel('Bağ', { exact: true }).selectOption({ label: 'Şamaxı Bağı' });
    await p.waitForTimeout(1400);
    show('F1 after farm → Şamaxı', {
      lines: await watched(d),
      product: await d.getByRole('combobox', { name: SORT }).inputValue(),
      qty: await qtyOf(d).inputValue(),
      receiver: await d.getByRole('combobox', { name: /^Qəbul edən/ }).inputValue(),
      receivers: await options(p, d, /^Qəbul edən/),
      sorts: (await options(p, d, SORT)).items,
    });
    await p.context().close();
  }

  if (on('fail')) {
    const p = await login(browser, { width });
    const d = await openDrawer(p);
    await pick(p, d, SORT, 'Golden');
    await p.waitForTimeout(900);
    show('X0 Golden answered', await watched(d));
    await gate(p, [{ match: '/finance/sales/preview', method: 'POST', fail: 500 }]);
    await qtyOf(d).fill('99999');
    await priceOf(d).fill('1');
    await p.waitForTimeout(1600);
    const callout = (await d.innerText()).split('\n').filter((x) => x.trim()).slice(0, 12);
    show('X1 preview 500 after a qty', { lines: await watched(d), callout, hits: await hits(p), save: await saveState(d) });
    await gate(p, []);
    await qtyOf(d).fill('99998');
    await p.waitForTimeout(1600);
    show('X2 preview back', { lines: await watched(d) });
    await p.context().close();
  }

  if (on('r53') || on('dbl')) {
    for (const mode of ['r53', 'dbl']) {
      if (!on(mode)) continue;
      const p = await login(browser, { width });
      const d = await openDrawer(p);
      await pick(p, d, SORT, 'Fuji');
      await qtyOf(d).fill('10');
      await priceOf(d).fill('2');
      await pick(p, d, /^Müştəri/, 'Bakı');
      await pick(p, d, /^Qəbul edən/, 'Elşən');
      await p.waitForTimeout(1200);
      show(`${mode} S0 ready`, await saveState(d));
      if (mode === 'r53') {
        await gate(p, [{ match: '/finance/sales', end: true, method: 'POST', rewrite: { receivedById: 'emp-f1-2' } }]);
        await saveOf(d).click();
        await p.waitForTimeout(1500);
        const err = await d.getByText(/icazəsi yoxdur/).allInnerTexts();
        show('r53 S1 answer', { err, open: await d.isVisible(), sent: (await sent(p)).filter((x) => x.includes('/finance/sales ')) });
      } else {
        await gate(p, [{ match: '/finance/sales', end: true, method: 'POST', delay: 1500 }]);
        await saveOf(d).dblclick();
        await p.waitForTimeout(200);
        show('dbl S1 during', await saveState(d));
        await p.waitForTimeout(2500);
        const posts = (await sent(p)).filter((x) => /POST \S*\/v1\/finance\/sales /.test(x));
        show('dbl S2 after', { posts: posts.length, open: await d.isVisible().catch(() => false), toast: await p.locator('[data-sonner-toast], [role=status]').allInnerTexts().catch(() => []) });
      }
      await p.context().close();
    }
  }

  if (on('pay')) {
    const p = await login(browser, { width });
    const d = await openDrawer(p);
    const recv = () => d.getByRole('combobox', { name: /^Qəbul edən/ }).count();
    show('P0 cash', await recv());
    await d.getByRole('button', { name: 'Nisyə (borc)' }).click();
    await p.waitForTimeout(300);
    show('P1 nisyə no beh', await recv());
    const beh = d.getByRole('textbox', { name: /^Beh/ });
    for (const v of ['5', '0', '0,004', '0.01', 'abc']) {
      await beh.fill(v);
      await p.waitForTimeout(300);
      show(`P2 nisyə beh «${v}»`, (await recv()) ? (await options(p, d, /^Qəbul edən/)).items : 0);
    }
    await d.getByRole('button', { name: 'Köhnə qeyd' }).click();
    await p.waitForTimeout(300);
    show('P3 retro', await recv());
    await p.context().close();
  }

  if (on('esc')) {
    const p = await login(browser, { width });
    let d = await openDrawer(p);
    await pick(p, d, SORT, 'Golden');
    await p.keyboard.press('Escape');
    await p.waitForTimeout(500);
    show('Q1 Escape (focus on body)', { open: await d.isVisible().catch(() => false) });
    if (!(await d.isVisible().catch(() => false))) d = await openDrawer(p);
    await p.mouse.click(10, 450);
    await p.waitForTimeout(500);
    show('Q2 outside click', { open: await d.isVisible().catch(() => false) });
    await p.context().close();
  }

  if (on('roles')) {
    for (const email of (process.argv[4] ? [process.argv[4]] : ['muhasib@shoomla.az', 'menecer@shoomla.az', 'aqronom@shoomla.az', 'operator@shoomla.az', 'baxis@shoomla.az', 'yeni@shoomla.az', 'sahib@shoomla.az'])) {
      const p = await login(browser, { width, email });
      const btn = p.getByRole('button', { name: /Yeni gəlir/ });
      const has = await btn.count();
      const out = { url: p.url().replace('http://localhost:5173', ''), button: has };
      if (has) {
        const d = await openDrawer(p);
        out.farm = await d.getByLabel('Bağ', { exact: true }).evaluate((s) => [...s.options].map((o) => `${o.text}${o.selected ? '*' : ''}`));
        out.lines = await watched(d);
        out.receivers = await options(p, d, /^Qəbul edən/).catch((e) => String(e).slice(0, 80));
      }
      show(`ROLE ${email}`, out);
      if (email === 'sahib@shoomla.az') {
        await p.getByRole('button', { name: 'Ləğv et' }).click().catch(() => {});
        await p.waitForTimeout(400);
        await pickFarm(p, 'Bütün bağlar');
        const d = await openDrawer(p);
        show('ALL sahib «Bütün bağlar»', {
          farm: await d.getByLabel('Bağ', { exact: true }).evaluate((s) => [...s.options].map((o) => `${o.text}${o.selected ? '*' : ''}`)),
          receivers: await options(p, d, /^Qəbul edən/),
        });
        await pick(p, d, SORT, 'Golden');
        show('ALL Golden', await watched(d));
      }
      await p.context().close();
    }
  }

  if (on('style')) {
    const p = await login(browser, { width });
    const d = await openDrawer(p);
    await pick(p, d, SORT, 'Golden');
    await qtyOf(d).fill('99999');
    await priceOf(d).fill('1');
    await p.waitForTimeout(1300);
    const line = d.getByText(/^Bu sezon/).first();
    show('Y1 stock line', await line.evaluate((e) => {
      const c = getComputedStyle(e); const box = e.parentElement.parentElement; const b = getComputedStyle(box); const r = box.getBoundingClientRect();
      return [c.fontSize, c.fontWeight, c.color, b.backgroundColor, b.borderTopColor, b.borderRadius, b.padding, `${Math.round(r.width)}x${Math.round(r.height)}`];
    }));
    const jw = d.getByText(/^Jurnaldakı/).first();
    show('Y2 journal warning', await jw.evaluate((e) => {
      const c = getComputedStyle(e); const box = e.parentElement; const b = getComputedStyle(box); const r = box.getBoundingClientRect();
      const icon = box.querySelector('svg'); const ic = icon ? getComputedStyle(icon) : null;
      return [c.fontSize, c.color, c.lineHeight, b.backgroundColor, b.borderTopColor, b.borderRadius, b.padding, `${Math.round(r.width)}x${Math.round(r.height)}`, ic ? `${ic.width} ${ic.color}` : null];
    }));
    const order = await d.evaluate((root) => {
      const want = /^(Bu sezon|Qəbul edən|Jurnaldakı|Yazdığın)/;
      return [...root.querySelectorAll('div, p, label, span')].filter((e) => e.children.length === 0 && want.test(e.innerText.trim())).map((e) => e.innerText.trim().slice(0, 18));
    });
    show('Y3 order', order);
    show('Y4 doc scroll', await p.evaluate(() => [document.documentElement.scrollWidth, innerWidth]));
    await p.context().close();
  }
} finally {
  await browser.close();
}
