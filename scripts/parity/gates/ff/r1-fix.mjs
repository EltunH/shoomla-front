// FF gate round 1 (checker), mock 5173: B-9 writing the supplier on the party-less record (Sərmayə detail → «Tərəf»
// fix) moves the debt to the party (line gone, card same, party row +); B-10 «Bütün bağlar» (teskilat@, f4 + f5).
// Usage: timeout 280 node scripts/parity/gates/ff/r1-fix.mjs > scripts/parity/gates/ff/out/r1-fix.txt
import { go, open, pickFarm, show, toastAfter, tr, wait } from '../bg5/lib.mjs';
import { launch } from '../bg5/lock.mjs';
import { INIT, cardOf, kassa, report, rows, seed } from './r1-lib.mjs';

const browser = await launch();
const step = async (tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
  }
};
const named = async (p, name) => (await rows(p)).rows?.filter((r) => r.startsWith(`${name} |`) || r.startsWith('Təchizatçısız')) ?? [];
try {
  await step('B-9 party fix', async () => {
    const { page: p, log } = await open(browser, { email: 'sahib@shoomla.az', width: 1280, init: INIT });
    show('seed', await seed(p, [['f1', 'TA-921', 900]]));
    await kassa(p);
    show('F0 card', await cardOf(p));
    show('F0 Yara + line', await named(p, 'Yara Azerbaijan'));
    await go(p, '/finance?tab=capex');
    await wait(p, 1000);
    await p.getByRole('button', { name: /TA-921/ }).first().click();
    await wait(p, 1000);
    const d = p.locator('[role="dialog"]').last();
    show('F detail partyFix block', await d.getByText(tr('finance.expenseDetail.partyFix.title')).count());
    await d.getByPlaceholder(tr('finance.expenseDetail.partyFix.placeholder')).click();
    await wait(p, 500);
    await p.getByRole('option', { name: 'Yara Azerbaijan' }).first().click();
    await d.getByRole('button', { name: tr('finance.expenseDetail.partyFix.save') }).click();
    show('F toast', await toastAfter(p));
    await p.keyboard.press('Escape');
    await wait(p, 500);
    await kassa(p);
    show('F1 card (no wait)', await cardOf(p));
    show('F1 Yara + line', await named(p, 'Yara Azerbaijan'));
    show('F writes', log.writes.filter((w) => !w.includes('/auth/')));
    show('F /v1>=400', log.bad.filter((b) => !b.includes('auth/refresh')));
    await p.context().close();
  });
  await step('B-10 all orchards', async () => {
    const { page: p, log } = await open(browser, { email: 'teskilat@shoomla.az', width: 1280, init: INIT });
    await pickFarm(p, 'Bütün bağlar');
    show('seed', await seed(p, [['f4', 'TA-922', 700], ['f5', 'TA-923', 1300]]));
    await kassa(p);
    await report(p, 'ALL 1280');
    await p.setViewportSize({ width: 390, height: 900 });
    await wait(p, 800);
    await report(p, 'ALL 390');
    show('ALL /v1>=400', log.bad.filter((b) => !b.includes('auth/refresh')));
    await p.context().close();
  });
  await step('B-10 sahib all orchards with party rows', async () => {
    const { page: p } = await open(browser, { email: 'sahib@shoomla.az', width: 1280, init: INIT });
    await pickFarm(p, 'Bütün bağlar');
    show('seed', await seed(p, [['f1', 'TA-924', 900], ['f2', 'TA-925', 1100]]));
    await kassa(p);
    const r = await rows(p);
    show('SALL card', await cardOf(p));
    show('SALL last 3 rows', r.rows?.slice(-3));
    show('SALL line', r.line);
    show('SALL party row sub sample', await p.evaluate(() => [...document.querySelectorAll('main [data-row]')].slice(0, 2).map((row) => row.children[0].children[1]?.innerText.replace(/\n/g, ' | '))));
    await p.context().close();
  });
} finally {
  await browser.close();
}
