// FF gate round 1 (checker), mock 5173, Sahib (Quba Bağı f1). Card / line follow the mock's own record (seed, amount
// change, void), the Dashboard «Verəcək» does not move (Q674 a), hidden «Ödə» copy (a11y, Tab, click), 1280 / 390.
// Usage: timeout 280 node scripts/parity/gates/ff/r1-mock.mjs > scripts/parity/gates/ff/out/r1-mock.txt
import { go, open, show, wait } from '../bg5/lib.mjs';
import { launch } from '../bg5/lock.mjs';
import { INIT, LINE, ariaOfLine, cardOf, clickHidden, inDb, kassa, report, rows, seed, tabStops } from './r1-lib.mjs';

const browser = await launch();
const step = async (tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
  }
};
const STALE = 31_000; // queryClient STALE_MS 30 s: a direct db write invalidates nothing
try {
  const { page: p, log } = await open(browser, { email: 'sahib@shoomla.az', width: 1280, init: INIT });
  const dash = [];
  p.on('response', async (r) => {
    const u = new URL(r.url());
    if (u.pathname === '/v1/dashboard/summary' || u.pathname === '/v1/balances/summary') {
      const j = await r.json().catch(() => null);
      const d = j?.data;
      dash.push(`${u.pathname}${u.search} ${r.status()} ${u.pathname.includes('dashboard') ? `payable=${JSON.stringify(d?.payable ?? d?.debts ?? null).slice(0, 160)}` : `payableExternal=${d?.payableExternal} payableNoParty=${d?.payableNoParty}`}`);
    }
  });
  const dashText = async () => {
    await go(p, '/');
    await wait(p, 1200);
    return p.evaluate(() => {
      const hits = [...document.querySelectorAll('main a, main div')].filter((el) => /^Verəcək/.test(el.innerText.trim()) && /₼/.test(el.innerText) && el.innerText.length < 200);
      hits.sort((a, b) => a.innerText.length - b.innerText.length);
      return hits[0]?.innerText.replace(/\s+/g, ' ').trim() ?? 'none';
    });
  };
  await step('D0', async () => show('D0 dashboard Verəcək', await dashText()));
  await step('K0', async () => {
    await kassa(p);
    await report(p, 'K0');
  });
  await step('S1 seed 900', async () => {
    show('S1 seed', await seed(p, [['f1', 'TA-901', 900]]));
    await wait(p, STALE);
    show('D1 dashboard Verəcək', await dashText());
    await kassa(p);
    await report(p, 'K1-1280');
    show('K1-1280 aria of line', await ariaOfLine(p));
    show('K1-1280 tab stops', await tabStops(p));
    show('K1-1280 click hidden', await clickHidden(p));
  });
  await step('K1 390', async () => {
    await p.setViewportSize({ width: 390, height: 900 });
    await wait(p, 900);
    await report(p, 'K1-390');
    show('K1-390 tab stops', await tabStops(p));
    show('K1-390 click hidden', await clickHidden(p));
    await p.setViewportSize({ width: 1280, height: 900 });
    await wait(p, 600);
  });
  await step('S2 amount 900 -> 2500', async () => {
    show('S2 change', await inDb(p, `const e = db.financeEvents.find((x) => x.docNo === 'TA-901'); e.amount = 2500; return e.amount;`));
    await wait(p, STALE);
    await kassa(p);
    show('K2 card', await cardOf(p));
    show('K2 line', (await rows(p)).rows?.filter((r) => r.startsWith(LINE)));
  });
  await step('S3 void', async () => {
    show('S3 void', await inDb(p, `const e = db.financeEvents.find((x) => x.docNo === 'TA-901'); e.status = 'VOID'; return e.status;`));
    await wait(p, STALE);
    await kassa(p);
    show('K3 card', await cardOf(p));
    show('K3 line', (await rows(p)).rows?.filter((r) => r.startsWith(LINE)));
  });
  show('summary reads', dash);
  show('/v1>=400', log.bad);
  show('console errors', log.errors);
  show('writes', log.writes);
} finally {
  await browser.close();
}
