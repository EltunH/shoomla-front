// S3 B9b gate round 2 (app side): re-check of the round 1 fixes on the seed orphan «Anker» (Alma · 1-ci kvartal,
// rows 1–90 of 84, 3 ₼/ədəd, 120 ədəd) on /materials and /finance?tab=write-offs.
// Parts: edge (typed values -> POST body, red line, dialog state; the dialog is closed with «İmtina» after a no-op),
// flow (cards, categories, strip, banner, Anbarda / Yararsız before; partial return 50; whole loss of the rest; every
// reader after; Ziyan row, stats, detail), place (chip and pills sizes, wrap and hover filter), allfarms (the
// «Bütün bağlar» view after a move), menecer (a writer's whole return).
// Usage: node scripts/parity/s3-b9/gate-b9b-r2-app.mjs [width] [edge|flow|place|allfarms|menecer]
import { chromium, login, show, pickFarm, figures } from '../s3-b4/gate-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'flow';
const browser = await chromium.launch();

const field = (p) => p.getByRole('heading', { name: 'Sahədə işlək' }).locator('xpath=ancestor::section[1]');
const group = (p, name) => p.getByRole('heading', { name, exact: true }).locator('xpath=ancestor::section[1]');
const tap = (p) =>
  p.evaluate(() => {
    window.__posts = [];
    const f = window.fetch;
    window.fetch = (input, init) => {
      const url = typeof input === 'string' ? input : input.url;
      if (/materials\/field\/.+\/(return|write-off)/.test(url)) window.__posts.push(`${url.replace(/^.*\/v1/, '')} ${init?.body ?? ''}`);
      return f(input, init);
    };
  });
const posts = (p) => p.evaluate(() => window.__posts);
const nav = async (p, path) => {
  await p.evaluate((path) => { history.pushState({}, '', path); dispatchEvent(new PopStateEvent('popstate')); }, path);
  await p.waitForLoadState('networkidle');
  await p.waitForTimeout(900);
};
const toastsNow = (p) => p.evaluate(() => [...document.querySelectorAll('[data-sonner-toast], li[role="status"], [role="status"]')].map((e) => e.innerText.replace(/\s+/g, ' ').trim()));
const lines = async (sec) => ((await sec.count()) ? (await sec.innerText()).split('\n').map((x) => x.trim()).filter(Boolean) : null);
const cards = (p) => p.evaluate(() => [...document.querySelectorAll('button, div')].filter((e) => e.offsetParent && /^(Sahədə işlək|Anbarda|Yararsız)\n/.test(e.innerText) && e.innerText.length < 70).map((e) => e.innerText.replace(/\s+/g, ' ')).filter((x, i, a) => a.indexOf(x) === i));
const cats = (p) => p.evaluate(() => [...document.querySelectorAll('button')].filter((e) => e.offsetParent && /^(Hamısı|İnventar|Aqrokimya|Tinglər|Texnika|Aqreqat)/.test(e.innerText.trim())).map((e) => e.innerText.replace(/\s+/g, ' ')));
async function openRow(sec, p, name) {
  const row = sec.getByRole('button', { name: new RegExp(`^${name}`) }).first();
  if (!(await row.count())) return false;
  if ((await row.getAttribute('aria-expanded')) !== 'true') { await row.evaluate((e) => e.click()); await p.waitForTimeout(300); }
  return true;
}
async function openDialog(p, action) {
  await field(p).getByRole('button', { name: action === 'return' ? 'anbara qaytar' : 'ziyan yaz', exact: true }).click();
  const d = p.getByRole('dialog');
  await d.waitFor();
  await p.waitForTimeout(250);
  return d;
}
const confirmName = (action) => (action === 'return' ? 'Anbara qaytar' : 'Ziyan yaz');
async function readers(p, tag) {
  show(`${tag} cards`, await cards(p));
  show(`${tag} categories`, await cats(p));
  show(`${tag} strip / banner`, await figures(p));
  const f = field(p);
  show(`${tag} Sahədə head`, (await lines(f))?.slice(0, 3));
  show(`${tag} Sahədə Anker`, (await openRow(f, p, 'Anker')) ? (await lines(f)).filter((x, i, a) => i >= a.indexOf('Anker') && i < a.indexOf('Anker') + 10) : 'no Anker row');
  for (const g of ['Anbarda', 'Yararsız']) {
    const sec = group(p, g);
    const has = await openRow(sec, p, 'Anker');
    const all = await lines(sec);
    show(`${tag} ${g} head`, all?.slice(0, 3));
    show(`${tag} ${g} Anker`, has ? all.filter((x, i, a) => i >= a.indexOf('Anker') && i < a.indexOf('Anker') + 12) : 'no Anker row');
  }
}
async function journal(p, tag) {
  await nav(p, '/finance?tab=write-offs');
  const txt = (await p.locator('main').innerText()).split('\n').map((x) => x.trim()).filter(Boolean);
  const at = txt.map((x, i) => (/Silinmiş cərgəyə istinad|Anker/.test(x) ? i : -1)).filter((i) => i >= 0);
  show(`${tag} journal rows`, at.map((i) => txt.slice(Math.max(0, i - 3), i + 4).join(' | ')));
  show(`${tag} journal stats`, txt.filter((x) => /qeyd|₼/.test(x)).slice(0, 12));
  const row = p.getByRole('button', { name: /^Silinmiş cərgəyə istinad.*ətraflı$/ }).first();
  if (await row.count()) {
    await row.click(); await p.waitForTimeout(600);
    show(`${tag} detail`, await p.getByRole('dialog').last().innerText().then((x) => x.replace(/\s+/g, ' ')).catch(() => null));
    await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  }
  await nav(p, '/materials');
}

try {
  if (part === 'edge') {
    const p = await login(browser, { width });
    await openRow(field(p), p, 'Anker');
    await tap(p);
    // No-op values first (the record stays 120); each one closes with «İmtina».
    for (const [action, v] of [['return', 'abc'], ['return', '1.2.3'], ['return', '0.0001'], ['return', '0,0004'], ['loss', '0.0001'], ['return', '120.005'], ['loss', '1e2'], ['return', '+5'], ['return', '.5'], ['return', '5.']]) {
      const d = await openDialog(p, action);
      const input = d.getByRole('textbox');
      await input.fill(v); await p.waitForTimeout(150);
      const shown = await input.inputValue();
      const over = await d.getByText(/^Maksimumdan çoxdur/).count();
      const invalid = await input.getAttribute('aria-invalid');
      const n = (await posts(p)).length;
      await d.getByRole('button', { name: confirmName(action), exact: true }).click();
      await p.waitForTimeout(900);
      const open = await p.getByRole('dialog').count();
      const msgs = open ? await p.getByRole('dialog').evaluate((e) => [...e.querySelectorAll('[role=alert], [id$=error], p')].map((x) => x.innerText.trim()).filter((x) => x && !/^(Az yazsan|Pul hərəkəti|\d)/.test(x))) : null;
      show(`E ${action} «${v}»`, { shown, over, invalid, sent: (await posts(p)).slice(n), open, msgs, toasts: await toastsNow(p) });
      if (open) { await p.getByRole('dialog').getByRole('button', { name: 'İmtina', exact: true }).click(); await p.waitForTimeout(300); }
    }
    // Values that move: each on its own login.
    await p.context().close();
    for (const [action, v] of [['return', '120.0041'], ['return', '120.0004'], ['return', '120.004'], ['return', '119.9996'], ['loss', '0.0005'], ['return', ' 50 ']]) {
      const q = await login(browser, { width });
      await openRow(field(q), q, 'Anker');
      await tap(q);
      const d = await openDialog(q, action);
      await d.getByRole('textbox').fill(v); await q.waitForTimeout(150);
      const over = await d.getByText(/^Maksimumdan çoxdur/).count();
      await d.getByRole('button', { name: confirmName(action), exact: true }).click();
      await q.waitForTimeout(1200);
      const f = field(q);
      show(`M ${action} «${v}»`, { over, sent: await posts(q), open: await q.getByRole('dialog').count(), toasts: await toastsNow(q), anker: (await openRow(f, q, 'Anker')) ? (await lines(f)).filter((x, i, a) => i > a.indexOf('Anker') && i < a.indexOf('Anker') + 4) : 'gone', head: (await lines(f)).slice(2, 3) });
      await q.context().close();
    }
  }

  if (part === 'flow') {
    const p = await login(browser, { width });
    await readers(p, 'B0');
    await journal(p, 'B0');
    await openRow(field(p), p, 'Anker');
    let d = await openDialog(p, 'loss');
    show('B1 loss dialog text', await d.locator('p').first().innerText());
    await d.getByRole('button', { name: 'İmtina', exact: true }).click(); await p.waitForTimeout(300);
    await tap(p);
    d = await openDialog(p, 'return');
    await d.getByRole('textbox').fill('50');
    await d.getByRole('button', { name: 'Anbara qaytar', exact: true }).click();
    await p.waitForTimeout(1200);
    show('P1 toasts', await toastsNow(p));
    await readers(p, 'P1');
    await openRow(field(p), p, 'Anker');
    d = await openDialog(p, 'loss');
    show('W0 loss dialog', await d.evaluate((e) => `${e.querySelector('p').innerText} | input=${e.querySelector('input').value}`));
    await d.getByRole('button', { name: 'Ziyan yaz', exact: true }).click();
    await p.waitForTimeout(1200);
    show('W1 posts', await posts(p));
    show('W1 toasts', await toastsNow(p));
    await readers(p, 'W1');
    await journal(p, 'W1');
  }

  if (part === 'place') {
    const p = await login(browser, { width });
    await openRow(field(p), p, 'Anker');
    const m = await p.evaluate(() => {
      const items = [...document.querySelectorAll('span, button')].filter((e) => e.offsetParent && /^(silinmiş cərgəyə istinad|anbara qaytar|ziyan yaz|Alma · 1-ci kvartal · cərgə 1–90)$/.test(e.innerText.trim()));
      return items.map((e) => {
        const r = e.getBoundingClientRect();
        const c = getComputedStyle(e);
        return `${e.innerText.trim()} ${Math.round(r.width)}x${Math.round(r.height)} @${Math.round(r.left)},${Math.round(r.top)} flex ${c.flex} ws ${c.whiteSpace} svg ${e.querySelectorAll('svg').length}`;
      });
    });
    show('L0 place items', m);
    const pill = field(p).getByRole('button', { name: 'ziyan yaz', exact: true });
    const f0 = await pill.evaluate((e) => getComputedStyle(e).filter);
    await pill.hover(); await p.waitForTimeout(250);
    show('L1 pill filter before / hover', [f0, await pill.evaluate((e) => getComputedStyle(e).filter)]);
    show('L2 scroll', await p.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]));
  }

  if (part === 'allfarms') {
    const p = await login(browser, { width });
    await openRow(field(p), p, 'Anker');
    const d = await openDialog(p, 'return');
    await d.getByRole('textbox').fill('50');
    await d.getByRole('button', { name: 'Anbara qaytar', exact: true }).click();
    await p.waitForTimeout(1200);
    await pickFarm(p, 'Bütün bağlar');
    await readers(p, 'A1');
  }

  if (part === 'menecer') {
    const p = await login(browser, { width, email: 'menecer@shoomla.az' });
    await openRow(field(p), p, 'Anker');
    await tap(p);
    const d = await openDialog(p, 'return');
    await d.getByRole('button', { name: 'Anbara qaytar', exact: true }).click();
    await p.waitForTimeout(1200);
    show('N0 posts / toasts', { posts: await posts(p), toasts: await toastsNow(p) });
    await readers(p, 'N1');
  }

  if (part === 'twoloss') {
    // Loss 50, then the rest: the «Yararsız» lines of one place and price (the prototype merges them, P:10284-10287).
    const p = await login(browser, { width });
    await openRow(field(p), p, 'Anker');
    for (const v of ['50', '']) {
      const d = await openDialog(p, 'loss');
      await d.getByRole('textbox').fill(v);
      await d.getByRole('button', { name: 'Ziyan yaz', exact: true }).click();
      await p.waitForTimeout(1200);
      show(`T toasts after «${v}»`, await toastsNow(p));
      if (v) await openRow(field(p), p, 'Anker');
    }
    await readers(p, 'T1');
    await journal(p, 'T1');
  }

  if (part === 'remnant') {
    // A qty that leaves under 0.004 in the field (the prototype moves the whole row then, P:10255 `q<=rem+0.004`),
    // and a qty of at most 0.004 (the prototype moves nothing, P:10254 `rem<=0.004`).
    for (const [action, v] of [['return', '119.997'], ['loss', '119.999'], ['return', '0.002'], ['loss', '0.004']]) {
      const p = await login(browser, { width });
      await openRow(field(p), p, 'Anker');
      await tap(p);
      const d = await openDialog(p, action);
      await d.getByRole('textbox').fill(v);
      await d.getByRole('button', { name: confirmName(action), exact: true }).click();
      await p.waitForTimeout(1200);
      const f = field(p);
      show(`R ${action} «${v}»`, { sent: await posts(p), toasts: await toastsNow(p), head: (await lines(f)).slice(2, 3), anker: (await openRow(f, p, 'Anker')) ? (await lines(f)).filter((x, i, a) => i >= a.indexOf('Anker') && i < a.indexOf('Anker') + 10) : 'gone' });
      if (action === 'loss') await journal(p, `R ${v}`);
      await p.context().close();
    }
  }
} finally {
  await browser.close();
}
