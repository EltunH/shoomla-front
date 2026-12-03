// FF1 re-run after 6512d632 (mock 5173 only): the «Təchizatçısız» line's amount right edge against the party row above
// it, the line's visible / focusable buttons, and Tab from that row's «Ödə», at 1280 and 390, as Sahib and as Menecer
// (FINANCE read-only, no «Ödə»). The party-less event is seeded into the page's own mock db as in ff1-app.mjs.
// Usage: node scripts/parity/ff/ff1-rerun.mjs > <out outside the repo>
import { go, open, show, wait } from '../gates/bg5/lib.mjs';
import { launch } from '../gates/bg5/lock.mjs';

const browser = await launch();
const INIT = () => performance.setResourceTimingBufferSize(10000);
const seed = (p) =>
  p.evaluate(async () => {
    const names = performance.getEntriesByType('resource').map((e) => e.name);
    const dbUrl = names.find((n) => /\/src\/mocks\/db\.ts(\?|$)/.test(n));
    const finUrl = names.find((n) => /\/src\/mocks\/finance\.ts(\?|$)/.test(n));
    if (!dbUrl || !finUrl) return 'module url not listed';
    const { db } = await import(dbUrl);
    const { event } = await import(finUrl);
    db.financeEvents = [
      event({ farmId: 'f1', docNo: 'TA-301', kind: 'CAPEX', categoryId: 'fc-f1-well-water', amount: 900, payment: 'OWED', partyId: null, note: 'Tara alışı (TA-301)', assignedById: 'emp-f1-1' }),
      ...db.financeEvents,
    ];
    return `seeded via ${dbUrl.split('/').pop()}`;
  });
const kassa = async (p) => {
  await go(p, '/');
  await go(p, '/finance?tab=cash');
  await wait(p, 600);
  await p.getByRole('button', { name: /^Verəcək — kənar/ }).first().click();
  await wait(p, 1200);
};
/** The line row and the row above it: amount right edges, the line's visible / focusable buttons. */
const edges = (p) =>
  p.evaluate(() => {
    const own = (el) => [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join('').trim();
    const nameEl = [...document.querySelectorAll('main [data-row] div')].find((el) => own(el) === 'Təchizatçısız');
    if (!nameEl) return { found: false };
    const line = nameEl.closest('[data-row]');
    const prev = line.previousElementSibling;
    const amountOf = (row) => row.children[1];
    const right = (el) => Math.round(el.getBoundingClientRect().right * 10) / 10;
    const visibleButtons = [...line.querySelectorAll('button')].filter((b) => b.offsetParent && getComputedStyle(b).visibility !== 'hidden');
    const focusable = [...line.querySelectorAll('button, a, input, [tabindex]')].filter((b) => !b.closest('[inert]') && b.tabIndex >= 0);
    return {
      found: true,
      lineAmount: `${amountOf(line).innerText.trim()} right ${right(amountOf(line))}`,
      prevRow: prev ? `${prev.innerText.split('\n')[0]} · ${amountOf(prev).innerText.trim()} right ${right(amountOf(prev))}` : 'none',
      equal: prev ? right(amountOf(line)) === right(amountOf(prev)) : null,
      lineButtonsInDom: line.querySelectorAll('button').length,
      lineVisibleButtons: visibleButtons.length,
      lineFocusable: focusable.length,
      hiddenWrap: [...line.children].slice(2).map((c) => `${c.tagName} aria-hidden=${c.getAttribute('aria-hidden')} inert=${c.inert} vis=${getComputedStyle(c).visibility}`),
      prevButtons: prev ? [...prev.querySelectorAll('button')].map((b) => b.innerText.trim()) : [],
      // Every row: name · type chip · amount right edge · has «Ödə».
      allRows: [...line.parentElement.querySelectorAll(':scope > [data-row]')].map((row) => {
        const sub = row.children[0].children[1];
        return `${row.innerText.split('\n')[0]} · ${sub?.firstElementChild?.innerText.trim()} · ${right(amountOf(row))} · Ödə=${[...row.querySelectorAll('button')].some((b) => b.innerText.trim() === 'Ödə' && getComputedStyle(b).visibility !== 'hidden')}`;
      }),
    };
  });
/** Focus the row-above's «Ödə» (if any) and press Tab: where focus lands. */
const tabFromPrev = async (p) => {
  const ok = await p.evaluate(() => {
    const own = (el) => [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join('').trim();
    const line = [...document.querySelectorAll('main [data-row] div')].find((el) => own(el) === 'Təchizatçısız')?.closest('[data-row]');
    const pay = [...(line?.previousElementSibling?.querySelectorAll('button') ?? [])].find((b) => b.innerText.trim() === 'Ödə');
    if (!pay) return false;
    pay.focus();
    return document.activeElement === pay;
  });
  if (!ok) return 'no «Ödə» in the row above';
  await p.keyboard.press('Tab');
  return p.evaluate(() => {
    const a = document.activeElement;
    const own = (el) => [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join('').trim();
    const line = [...document.querySelectorAll('main [data-row] div')].find((el) => own(el) === 'Təchizatçısız')?.closest('[data-row]');
    return `${a.tagName} «${(a.innerText || a.getAttribute('aria-label') || a.title || '').trim().slice(0, 40)}» inLine=${Boolean(line?.contains(a))}`;
  });
};

try {
  for (const email of ['sahib@shoomla.az', 'menecer@shoomla.az']) {
    const { page: p, log } = await open(browser, { email, width: 1280, init: INIT });
    show(`${email} seed`, await seed(p));
    await wait(p, 31_000); // the direct db write invalidates nothing: wait out the 30 s staleTime
    await kassa(p);
    for (const width of [1280, 390]) {
      await p.setViewportSize({ width, height: 900 });
      await wait(p, 800);
      show(`${email} ${width} edges`, await edges(p));
      show(`${email} ${width} Tab from the row above's «Ödə»`, await tabFromPrev(p));
    }
    show(`${email} /v1>=400`, log.bad);
    await p.context().close();
  }
} finally {
  await browser.close();
}
