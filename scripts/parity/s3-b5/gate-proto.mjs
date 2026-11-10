// S3 B5 gate round 1, prototype side (owner data): kind switch with a real sort kept, quantity edge set, farm change with
// a receiver picked, roles who see «Yeni gəlir», «Bütün bağlar», measured stock line / warning box.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b5/gate-proto.mjs [width] [kind|edge|farm|roles|all|style]
import { chromium, openFin, modal, show, LOGINS } from '../fin-a/lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const on = (k) => part === 'all' || part === k;
const browser = await chromium.launch();

const body = (p) => p.locator('.agri-drawer-body');
const inp = (p, ph) => body(p).locator(`input[placeholder="${ph}"]`);
const ddItems = (p) =>
  p.evaluate(() => {
    const box = [...document.querySelectorAll('.agri-drawer-body [data-selbox] div')].find((d) => getComputedStyle(d).overflowY === 'auto');
    return box ? [...box.children].map((c) => c.innerText.trim()) : [];
  });
const ddPick = async (p, t) => {
  const got = await p.evaluate((t) => {
    const box = [...document.querySelectorAll('.agri-drawer-body [data-selbox] div')].find((d) => getComputedStyle(d).overflowY === 'auto');
    const c = box && [...box.children].find((x) => x.innerText.trim().startsWith(t));
    if (c) c.click();
    return c ? c.innerText.trim() : null;
  }, t);
  await p.waitForTimeout(400);
  return got;
};
async function openDrawer(p) {
  await p.getByRole('button', { name: /Yeni gəlir/ }).first().click();
  await p.waitForTimeout(700);
}
async function pickIn(p, ph, label) {
  await inp(p, ph).click();
  await p.waitForTimeout(250);
  const got = await ddPick(p, label);
  await p.keyboard.press('Escape').catch(() => {});
  return got;
}
const watched = async (p) =>
  ((await modal(p))?.text ?? []).filter((x) => /^Bu sezon|ÇOXDUR|Jurnaldakı|Sərbəst yazılan|əkmə qeydi yoxdur/.test(x));
const qty = (p) => body(p).locator('input[placeholder="0"]');
const price = (p) => body(p).locator('input[placeholder="0.00"]').first();
const saveBtn = async (p) => ((await modal(p))?.buttons ?? []).filter((b) => /^(Gəliri|Yadda|Qeyd et)/.test(b));

try {
  if (on('kind')) {
    const p = await openFin(browser, width, { tab: 'Gəlir' });
    await openDrawer(p);
    await pickIn(p, 'sort axtar…', 'Golden');
    // Golden has an open purchase lot: pick «Öz yığımı» so the source is set (P:15573).
    const oz = body(p).getByRole('button', { name: 'Öz yığımı' });
    if (await oz.count()) await oz.click();
    await qty(p).fill('99999');
    await price(p).fill('1');
    await p.waitForTimeout(400);
    show('K1 Golden 99999 sale', await watched(p));
    await body(p).getByRole('button', { name: 'Xidmət / Digər gəlir' }).click();
    await p.waitForTimeout(400);
    show('K2 other kind, Golden + qty kept', { lines: await watched(p), text: ((await modal(p))?.text ?? []).slice(0, 14) });
    await body(p).getByRole('button', { name: 'Məhsul satışı' }).click();
    await p.waitForTimeout(400);
    show('K3 back to sale', { lines: await watched(p), qty: await qty(p).inputValue() });
    // Rozblov (no lots): the stock line and journal in the other kind.
    await pickIn(p, 'sort axtar…', 'Rozblov');
    await p.waitForTimeout(300);
    await body(p).getByRole('button', { name: 'Xidmət / Digər gəlir' }).click();
    await p.waitForTimeout(400);
    show('K4 Rozblov 99999 → other kind', await watched(p));
    await p.context().close();
  }

  if (on('edge')) {
    const p = await openFin(browser, width, { tab: 'Gəlir' });
    await openDrawer(p);
    await pickIn(p, 'sort axtar…', 'Rozblov');
    await price(p).fill('1');
    await qty(p).focus();
    await p.keyboard.press('Tab');
    await p.waitForTimeout(400);
    show('E0 Tab without typing', await watched(p));
    for (const q of ['', '0', '2.5', '5', '5', '6', '-5', '99999999']) {
      await qty(p).fill(q);
      await p.waitForTimeout(400);
      show(`E qty «${q}»`, { lines: await watched(p), save: await saveBtn(p) });
    }
    await p.context().close();
  }

  if (on('farm')) {
    for (const [farm, receiver, to] of [['Quba Bağı', 'Elçin Şəfa', 'Şamaxı Bağı'], ['QA-SEZON', 'QA-S Vəli Quliyev', 'Quba Bağı']]) {
      const p = await openFin(browser, width, { tab: 'Gəlir', farm });
      await openDrawer(p);
      await pickIn(p, 'sort axtar…', farm === 'Quba Bağı' ? 'Rozblov' : '');
      await qty(p).fill('3');
      const got = await pickIn(p, 'işçi axtar…', receiver);
      show(`F0 ${farm} receiver`, { got, value: await inp(p, 'işçi axtar…').inputValue() });
      const farmSel = body(p).locator('select').first();
      const opts = await farmSel.evaluate((s) => [...s.options].map((o) => o.text));
      await farmSel.selectOption({ label: opts.find((o) => o.startsWith(to.split(' ')[0])) });
      await p.waitForTimeout(600);
      show(`F1 ${farm} → ${to}`, {
        farmOpts: opts,
        receiver: await inp(p, 'işçi axtar…').inputValue(),
        sort: await inp(p, 'sort axtar…').inputValue(),
        qty: await qty(p).inputValue(),
        lines: await watched(p),
        save: await saveBtn(p),
      });
      await p.context().close();
    }
  }

  if (on('roles')) {
    for (const [role, email] of Object.entries(LOGINS)) {
      const p = await openFin(browser, width, { email, tab: 'Gəlir' });
      const n = await p.getByRole('button', { name: /Yeni gəlir/ }).count();
      const out = { button: n };
      if (n) {
        await openDrawer(p);
        out.farm = await body(p).locator('select').first().evaluate((s) => [...s.options].map((o) => `${o.text}${o.selected ? '*' : ''}`)).catch(() => null);
        out.lines = await watched(p);
        await inp(p, 'işçi axtar…').click().catch(() => {});
        await p.waitForTimeout(250);
        out.receivers = await ddItems(p);
      }
      show(`ROLE ${role} ${email}`, out);
      await p.context().close();
    }
    const p = await openFin(browser, width, { tab: 'Gəlir', farm: 'Bütün bağlar' });
    await openDrawer(p);
    show('ALL «Bütün bağlar»', {
      farm: await body(p).locator('select').first().evaluate((s) => [...s.options].map((o) => `${o.text}${o.selected ? '*' : ''}`)),
      kassa: ((await modal(p))?.text ?? []).filter((x) => /kassası · qalıq/.test(x)),
    });
    await p.context().close();
  }

  if (on('style')) {
    const p = await openFin(browser, width, { tab: 'Gəlir' });
    await openDrawer(p);
    await pickIn(p, 'sort axtar…', 'Rozblov');
    await qty(p).fill('99999');
    await price(p).fill('1');
    await p.waitForTimeout(400);
    const line = body(p).getByText(/^Bu sezon/).first();
    show('Y1 stock line', await line.evaluate((e) => {
      const c = getComputedStyle(e); let box = e.parentElement; while (box && getComputedStyle(box).backgroundColor === 'rgba(0, 0, 0, 0)') box = box.parentElement; const b = getComputedStyle(box); const r = box.getBoundingClientRect();
      return [c.fontSize, c.fontWeight, c.color, b.backgroundColor, b.borderTopColor, b.borderRadius, b.padding, `${Math.round(r.width)}x${Math.round(r.height)}`];
    }));
    const jw = body(p).getByText(/^Jurnaldakı/).first();
    show('Y2 journal warning', await jw.evaluate((e) => {
      const c = getComputedStyle(e); let box = e.parentElement; while (box && getComputedStyle(box).backgroundColor === 'rgba(0, 0, 0, 0)') box = box.parentElement; const b = getComputedStyle(box); const r = box.getBoundingClientRect();
      const icon = box.querySelector('svg, i'); const ic = icon ? getComputedStyle(icon) : null;
      return [c.fontSize, c.color, c.lineHeight, b.backgroundColor, b.borderTopColor, b.borderRadius, b.padding, `${Math.round(r.width)}x${Math.round(r.height)}`, ic ? `${ic.width} ${ic.color}` : null];
    }));
    const order = await body(p).evaluate((root) => {
      const want = /^(Bu sezon|Qəbul edən|Jurnaldakı|Yazdığın)/;
      return [...root.querySelectorAll('div, p, label, span')].filter((e) => e.children.length <= 2 && want.test(e.innerText.trim())).map((e) => e.innerText.trim().slice(0, 18));
    });
    show('Y3 order', [...new Set(order)]);
    show('Y4 doc scroll', await p.evaluate(() => [document.documentElement.scrollWidth, innerWidth]));
    await p.context().close();
  }
} finally {
  await browser.close();
}
