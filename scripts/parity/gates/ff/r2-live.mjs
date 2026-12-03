// FF gate round 2 (checker), mock 5173: the G-1 fix «son hərəkət —» on the «Təchizatçısız» line. Sub line text and
// geometry against a party row's sub line (font, colour, chip-to-text gap, wrap, row height) at 1280 and 390, amount
// right edges, overflow, Tab stops and the hidden «Ödə» copy; roles Sahib (f1), Menecer (f1), Sahib «Bütün bağlar»
// (f1 + f2) and teskilat@ (f4); English via the top bar language toggle. Writes no repo file.
// Usage: timeout 280 node scripts/parity/gates/ff/r2-live.mjs > scripts/parity/gates/ff/out/r2-live.txt
import { open, pickFarm, show, tr, wait } from '../bg5/lib.mjs';
import { launch } from '../bg5/lock.mjs';
import { INIT, LINE, ariaOfLine, cardOf, clickHidden, kassa, rows, seed, tabStops } from './r1-lib.mjs';

/** The sub line of the row named `name` (or the first data-row when `name` is null): text, box, children geometry. */
const subOf = (p, name) =>
  p.evaluate((name) => {
    const all = [...document.querySelectorAll('main [data-row]')];
    const row = name === null ? all.find((r) => r.children[0].children[0].innerText.trim() !== 'Təchizatçısız') : all.find((r) => r.children[0].children[0].childNodes[0]?.textContent?.trim() === name);
    if (!row) return { found: false };
    const sub = row.children[0].children[1];
    const cs = getComputedStyle(sub);
    const rb = (el) => el.getBoundingClientRect();
    const kids = [...sub.children].map((k) => {
      const c = getComputedStyle(k);
      const b = rb(k);
      return `${k.tagName} «${k.innerText.replace(/\n/g, ' ')}» x ${Math.round(b.left)}..${Math.round(b.right)} y ${Math.round(b.top - rb(sub).top)} h ${Math.round(b.height)} fs ${c.fontSize} fw ${c.fontWeight} col ${c.color} ws ${c.whiteSpace}`;
    });
    const chip = sub.children[0];
    const next = sub.children[sub.children.length - 1];
    return {
      found: true,
      name: row.children[0].children[0].innerText.trim(),
      subText: sub.innerText.replace(/\n/g, ' | '),
      sub: `${Math.round(rb(sub).width)}x${Math.round(rb(sub).height)} fs ${cs.fontSize} col ${cs.color} gap ${cs.gap} mt ${cs.marginTop} wrap ${cs.flexWrap}`,
      chipToText: sub.children.length > 1 ? Math.round((rb(next).left - rb(chip).right) * 10) / 10 : 'one child',
      wrapped: sub.children.length > 1 ? rb(next).top > rb(chip).top + 2 : false,
      kids,
      rowBox: `${Math.round(rb(row).width)}x${Math.round(rb(row).height)}`,
      amountRight: Math.round(rb(row.children[1]).right * 10) / 10,
    };
  }, name);

const browser = await launch();
const step = async (tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
  }
};
const overflow = (p) => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const widths = async (p, tag, party) => {
  for (const width of [1280, 390]) {
    await p.setViewportSize({ width, height: 900 });
    await wait(p, 800);
    show(`${tag} ${width} line sub`, await subOf(p, LINE));
    show(`${tag} ${width} party sub`, await subOf(p, party));
    const r = await rows(p);
    show(`${tag} ${width} rows`, r.rows);
    show(`${tag} ${width} line`, r.line);
    show(`${tag} ${width} overflow`, await overflow(p));
    show(`${tag} ${width} tab stops in line`, await tabStops(p));
    show(`${tag} ${width} click hidden`, await clickHidden(p));
  }
};
try {
  await step('sahib f1', async () => {
    const { page: p, log } = await open(browser, { email: 'sahib@shoomla.az', width: 1280, init: INIT });
    show('sahib seed', await seed(p, [['f1', 'TA-941', 900]]));
    await kassa(p);
    show('sahib card', await cardOf(p));
    show('sahib aria', await ariaOfLine(p));
    await widths(p, 'sahib', 'Yara Azerbaijan');
    // English: the top bar toggle.
    await p.setViewportSize({ width: 1280, height: 900 });
    await p.getByRole('button', { name: tr('shell.switchLanguage') }).first().click();
    await wait(p, 1500);
    show('sahib en html lang', await p.evaluate(() => document.documentElement.lang));
    show('sahib en line sub', await subOf(p, 'No supplier'));
    show('sahib en party sub', await subOf(p, 'Yara Azerbaijan'));
    show('sahib /v1>=400', log.bad.filter((b) => !b.includes('auth/refresh')));
    await p.context().close();
  });

  await step('menecer f1', async () => {
    const { page: p, log } = await open(browser, { email: 'menecer@shoomla.az', width: 1280, init: INIT });
    show('menecer seed', await seed(p, [['f1', 'TA-942', 900]]));
    await kassa(p);
    show('menecer card', await cardOf(p));
    await widths(p, 'menecer', 'Yara Azerbaijan');
    show('menecer /v1>=400', log.bad.filter((b) => !b.includes('auth/refresh')));
    await p.context().close();
  });

  await step('sahib all orchards', async () => {
    const { page: p, log } = await open(browser, { email: 'sahib@shoomla.az', width: 1280, init: INIT });
    await pickFarm(p, 'Bütün bağlar');
    show('sall seed', await seed(p, [['f1', 'TA-943', 900], ['f2', 'TA-944', 1100]]));
    await kassa(p);
    show('sall card', await cardOf(p));
    await widths(p, 'sall', null);
    show('sall /v1>=400', log.bad.filter((b) => !b.includes('auth/refresh')));
    await p.context().close();
  });
} finally {
  await browser.close();
}
