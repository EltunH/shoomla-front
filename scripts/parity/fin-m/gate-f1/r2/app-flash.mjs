// Gate F1 round 2 (app): what the record payment shows before the preview answers. Seeds the G-3 state (a 200 ₼ sale
// to Yara: the party owes 400 < MS-004 600), opens Məsrəf row «Ödə» on MS-004 and samples the intro and the amount
// every 40 ms for 1.6 s, printing each change with its time since the click.
// Usage: node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs scripts/parity/fin-m/gate-f1/r2/app-flash.mjs [width] [plain]
//   plain: no seed (the record is not capped; intro and amount should never change)
import { chromium, openApp } from '../../../a3-sz/gate-s1/lib.mjs';
import { show } from '../lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const plain = process.argv[3] === 'plain';
const browser = await chromium.launch();
try {
  const p = await openApp(browser, width, 'sahib@shoomla.az', '/finance?tab=write-offs');
  await p.waitForTimeout(1500);
  if (!plain) {
    await p.evaluate(async () => {
      const url = performance.getEntriesByType('resource').map((e) => e.name).find((n) => n.includes('/src/mocks/db.ts'));
      const { db } = await import(url);
      const gs = db.financeEvents.find((e) => e.docNo === 'GS-002');
      db.financeEvents = [...db.financeEvents, { ...gs, id: 'ev-gs-098', docNo: 'GS-098', partyId: 'pty-s-02', amount: 20_000, dueDate: null }];
    });
  }
  await p.evaluate(() => {
    history.pushState({}, '', '/finance?tab=opex');
    dispatchEvent(new PopStateEvent('popstate'));
  });
  await p.waitForTimeout(1800);
  await p.locator('main tr', { hasText: 'MS-004' }).last().getByRole('button', { name: /^Ödə — / }).click();
  const t0 = Date.now();
  let last = '';
  const seen = [];
  while (Date.now() - t0 < 1600) {
    const now = await p.evaluate(() => {
      const d = [...document.querySelectorAll('[role="dialog"]')].at(-1);
      if (!d) return 'no dialog';
      const intro = [...d.querySelectorAll('p')].find((e) => /^(Qeydin qalığı|Qalıq borcunuz)/.test(e.innerText))?.innerText ?? '';
      const amount = [...d.querySelectorAll('input')].find((i) => i.inputMode === 'decimal')?.value ?? '';
      const over = /Əminsinizsə/.test(d.innerText) ? ' +over' : '';
      return `${intro.slice(0, 26)} | amount ${amount}${over}`;
    });
    if (now !== last) seen.push(`${Date.now() - t0}ms ${now}`);
    last = now;
    await p.waitForTimeout(40);
  }
  show(plain ? 'plain MS-004' : 'offset MS-004', seen);
} finally {
  await browser.close();
}
