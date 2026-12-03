// FF gate round 1 (checker), mock 5173: the line per role (amount right edges, «Ödə», Tab), chips / sort / range as
// Sahib, the dashboard type link, the empty orchard (yeni@ f3: line alone, B-6) and «Bütün bağlar» (teskilat@ f4 + f5).
// The seed goes in before the first Kassa read, so no staleTime wait. Usage:
// timeout 280 node scripts/parity/gates/ff/r1-roles.mjs > scripts/parity/gates/ff/out/r1-roles.txt
import { go, open, show, wait } from '../bg5/lib.mjs';
import { launch } from '../bg5/lock.mjs';
import { INIT, LINE, clickHidden, kassa, report, rows, seed, tabStops } from './r1-lib.mjs';

const browser = await launch();
const step = async (tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
  }
};
const lineAt = async (p) => {
  const r = await rows(p);
  return r.line ? `line ${r.line.index}` : `no line (rows ${r.rows?.length ?? 'no section'}, empty text ${r.emptyText})`;
};
const sec = (p) => p.locator('section', { has: p.locator('h3', { hasText: /^Verəcək/ }) });
try {
  await step('sahib chips', async () => {
    const { page: p, log } = await open(browser, { email: 'sahib@shoomla.az', width: 1280, init: INIT });
    show('sahib seed', await seed(p, [['f1', 'TA-911', 900]]));
    await kassa(p);
    show('sahib start', await lineAt(p));
    for (const chip of ['İşçi', 'Təchizatçı', 'İşçi / briqada', 'Hamısı']) {
      await sec(p).getByRole('button', { name: chip, exact: true }).click();
      await wait(p, 700);
      show(`sahib chip «${chip}»`, await lineAt(p));
    }
    await sec(p).getByRole('button', { name: /^Tarix/ }).click();
    await wait(p, 700);
    show('sahib sort Tarix', await lineAt(p));
    await sec(p).getByLabel('Başlanğıc', { exact: false }).first().fill('2026-11-01').catch(async () => {
      await sec(p).locator('input[type=date]').first().fill('2026-11-01');
    });
    await sec(p).locator('input[type=date]').nth(1).fill('2026-11-30');
    await wait(p, 700);
    show('sahib range 01.11-30.11', await lineAt(p));
    show('sahib range band', await sec(p).locator('.bg-warning-tint').innerText().catch(() => 'none'));
    // The dashboard «İşçilərə borc» link: types EMPLOYEE,CREW from the URL.
    await go(p, '/');
    await go(p, '/finance?tab=cash&section=payable&type=EMPLOYEE,CREW');
    await wait(p, 1300);
    const r = await rows(p);
    show('sahib link type=EMPLOYEE,CREW chips', r.chips);
    show('sahib link type=EMPLOYEE,CREW', await lineAt(p));
    show('sahib /v1>=400', log.bad.filter((b) => !b.includes('auth/refresh')));
    await p.context().close();
  });

  for (const email of ['menecer@shoomla.az', 'muhasib@shoomla.az', 'baxis@shoomla.az']) {
    await step(email, async () => {
      const { page: p, log } = await open(browser, { email, width: 1280, init: INIT });
      show(`${email} seed`, await seed(p, [['f1', 'TA-912', 900]]));
      await kassa(p).catch((e) => show(`${email} kassa`, String(e).split('\n')[0]));
      for (const width of [1280, 390]) {
        await p.setViewportSize({ width, height: 900 });
        await wait(p, 800);
        await report(p, `${email} ${width}`);
        show(`${email} ${width} tab stops`, await tabStops(p));
        show(`${email} ${width} click hidden`, await clickHidden(p));
      }
      show(`${email} /v1>=400`, log.bad.filter((b) => !b.includes('auth/refresh')));
      await p.context().close();
    });
  }

  await step('yeni empty orchard', async () => {
    const { page: p, log } = await open(browser, { email: 'yeni@shoomla.az', width: 1280, init: INIT });
    await kassa(p);
    show('yeni before', await rows(p));
    show('yeni seed', await seed(p, [['f3', 'TA-913', 4200]]));
    await go(p, '/');
    await p.waitForTimeout(31_000);
    await kassa(p);
    await report(p, 'yeni 1280');
    await p.setViewportSize({ width: 390, height: 900 });
    await wait(p, 800);
    await report(p, 'yeni 390');
    show('yeni /v1>=400', log.bad.filter((b) => !b.includes('auth/refresh')));
    await p.context().close();
  });

  await step('teskilat all orchards', async () => {
    const { page: p, log } = await open(browser, { email: 'teskilat@shoomla.az', width: 1280, init: INIT });
    show('teskilat seed', await seed(p, [['f4', 'TA-914', 700], ['f5', 'TA-915', 1300]]));
    await kassa(p);
    show('teskilat scope', await p.evaluate(() => document.querySelector('header')?.innerText.replace(/\s+/g, ' ').slice(0, 120)));
    await report(p, 'teskilat 1280');
    show('teskilat /v1>=400', log.bad.filter((b) => !b.includes('auth/refresh')));
    await p.context().close();
  });
} finally {
  await browser.close();
}
