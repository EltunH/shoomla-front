// Group DS slice DS1: the İdarə paneli page head, the «İxrac» drawer, the three hero cards, the grids, roles and the
// view guard, the empty orchard (map `wiki/prototype/Dashboard Logic.md` §1, §2, §10). Adds to ds0: styles of the head
// and the hero cards, keyboard reach (what in the view takes focus, a Tab walk), the drawer's Escape / outside click,
// the hero per orchard, the Operator / Aqronom guard on a click of the logo. Writes stay in the throw-away context.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/ds/ds1-shell-hero-proto.mjs [width] [part]
//   part: all (default) | sahib | farms | roles
import { chromium, LOGINS, openAs, show, wait, step, mainLines, toasts } from '../s3-au/au-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const browser = await chromium.launch();

const hero = (p) =>
  p.evaluate(() => {
    const st = (el) => { if (!el) return null; const c = getComputedStyle(el); const r = el.getBoundingClientRect(); return `${Math.round(r.width)}x${Math.round(r.height)} bg ${c.backgroundColor} bd ${c.borderTopWidth} ${c.borderTopColor} r ${c.borderTopLeftRadius} pad ${c.padding} cur ${c.cursor} fs ${c.fontSize} fw ${c.fontWeight} col ${c.color} ls ${c.letterSpacing} mt ${c.marginTop}`; };
    const view = document.querySelector('main div.agri-view');
    if (!view) return null;
    const money = view.children[0];
    const mc = getComputedStyle(money);
    return {
      grid: `${mc.gridTemplateColumns} gap ${mc.gap} mb ${mc.marginBottom}`,
      cards: [...money.children].map((c) => ({ text: c.innerText.split('\n').map((t) => t.trim()).filter(Boolean), card: st(c), label: st(c.children[0]), value: st(c.children[1]), sub: st(c.children[2]), tabIndex: c.tabIndex, role: c.getAttribute('role') })),
    };
  });

const headRead = (p) =>
  p.evaluate(() => {
    const st = (el) => { if (!el) return null; const c = getComputedStyle(el); const r = el.getBoundingClientRect(); return `${Math.round(r.width)}x${Math.round(r.height)} bg ${c.backgroundColor} col ${c.color} r ${c.borderTopLeftRadius} pad ${c.padding} fs ${c.fontSize} fw ${c.fontWeight} ls ${c.letterSpacing} mt ${c.marginTop} flex ${c.flex}`; };
    const main = document.querySelector('main');
    const head = main.firstElementChild;
    const h = head.querySelector('h1, h2, div');
    const btns = [...head.querySelectorAll('button')].filter((b) => b.offsetParent);
    const title = [...head.querySelectorAll('*')].find((e) => e.childElementCount === 0 && e.innerText.trim() === 'İdarə paneli');
    const sub = [...head.querySelectorAll('*')].find((e) => e.childElementCount === 0 && /Təşkilat üzrə/.test(e.innerText));
    return { title: st(title), sub: st(sub), buttons: btns.map((b) => `${b.innerText.trim()} | ${st(b)} | svg ${b.querySelector('svg')?.getAttribute('width')}`), banner: [...main.querySelectorAll('div')].some((d) => /yalnız baxış|Baxış rejimi/i.test(d.innerText) && d.childElementCount < 4), h: !!h };
  });

const focusables = (p) =>
  p.evaluate(() => {
    const view = document.querySelector('main div.agri-view');
    if (!view) return null;
    return [...view.querySelectorAll('button, a[href], input, select, textarea, [tabindex]')].map((e) => `${e.tagName} ${e.innerText?.trim().slice(0, 30)}`);
  });

const tabWalk = async (p, n) => {
  await p.locator('main').click({ position: { x: 5, y: 5 } }).catch(() => {});
  const seen = [];
  for (let i = 0; i < n; i++) {
    await p.keyboard.press('Tab');
    seen.push(await p.evaluate(() => { const a = document.activeElement; const inView = !!a?.closest('div.agri-view'); return `${a?.tagName}${inView ? '[view]' : ''} ${(a?.innerText || a?.getAttribute('aria-label') || '').trim().split('\n')[0].slice(0, 24)}`; }));
  }
  return seen;
};

const pickFarm = async (p, label) => {
  await p.locator('header button').nth(1).click(); await wait(p, 500);
  const row = p.locator('div.agri-row:visible').filter({ has: p.locator('span', { hasText: new RegExp(`^${label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`) }) });
  await row.first().click({ timeout: 5000 }); await wait(p, 900);
  if (width < 820) await p.keyboard.press('Escape');
};

const drawerRead = (p) =>
  p.evaluate(() => {
    const sel = [...document.querySelectorAll('select')].find((s) => s.offsetParent && [...s.options].some((o) => o.value === 'fin'));
    if (!sel) return null;
    let d = sel; while (d && d.parentElement && getComputedStyle(d).position !== 'fixed') d = d.parentElement;
    const r = d.getBoundingClientRect();
    return { value: sel.value, n: sel.options.length, box: `${Math.round(r.width)}x${Math.round(r.height)} x ${Math.round(r.x)}`, text: d.innerText.split('\n').map((t) => t.trim()).filter(Boolean).slice(0, 10) };
  });

try {
  if (part === 'all' || part === 'sahib') {
    const p = await openAs(browser, width, LOGINS.sahib);
    show('S landing', await mainLines(p, 2));
    show('S head', await headRead(p));
    show('S hero', await hero(p));
    show('S overflow', await p.evaluate(() => `${document.documentElement.scrollWidth}/${document.documentElement.clientWidth}`));
    show('S view focusables', await focusables(p));
    show('S tab walk', await tabWalk(p, 14));
    await step('S hero 1 Enter', async () => {
      // A card that cannot take focus: focus it by script and press Enter, to see if a key opens it.
      await p.locator('main div.agri-view > div:nth-child(1) > div:nth-child(1)').evaluate((e) => e.focus());
      const focused = await p.evaluate(() => document.activeElement?.closest('div.agri-view') !== null && document.activeElement?.tagName);
      await p.keyboard.press('Enter'); await wait(p, 600);
      show('S hero 1 Enter', { focused, after: await mainLines(p, 1) });
    });
    await step('X drawer', async () => {
      if (!(await mainLines(p, 1))[0]?.startsWith('İdarə paneli')) { await p.locator('.agri-nav', { hasText: 'İdarə paneli' }).click().catch(() => {}); await wait(p, 800); }
      await p.locator('main button', { hasText: 'İxrac' }).first().click(); await wait(p, 700);
      show('X open', await drawerRead(p));
      await p.keyboard.press('Escape'); await wait(p, 400);
      show('X after Escape', (await drawerRead(p)) ? 'open' : 'closed');
      await p.mouse.click(10, 450); await wait(p, 400);
      show('X after outside click', (await drawerRead(p)) ? 'open' : 'closed');
      await p.locator('button:visible', { hasText: /^(Ləğv et|İmtina|Bağla)$/ }).last().click().catch(() => {});
      await wait(p, 300);
      show('X after close button', (await drawerRead(p)) ? 'open' : 'closed');
    });
    if (part === 'all') {
      await step('F farms', async () => {
        for (const n of ['Bütün bağlar', 'Şamaxı Bağı', 'qa-bağ', 'QA-SEZON-2', 'Test']) {
          await pickFarm(p, n);
          if (!(await mainLines(p, 1))[0]?.startsWith('İdarə paneli')) { show(`F ${n}`, await mainLines(p, 2)); continue; }
          const h = await hero(p);
          show(`F ${n} hero`, h?.cards.map((c) => [c.text, c.card.split(' cur')[0], c.value.match(/col [^ ]+ [^ ]+ [^ ]+/)?.[0]]));
          show(`F ${n} toasts`, await toasts(p));
        }
      });
    }
    await p.context().close();
  }

  if (part === 'all' || part === 'roles') {
    for (const [who, email] of [['Operator kamran', LOGINS.operator], ['qa-aqronom', LOGINS.qaAqronom], ['Mühasib test', LOGINS.muhasib], ['qa-baxis', LOGINS.qaBaxis]]) {
      await step(`R ${who}`, async () => {
        const q = await openAs(browser, width, email);
        show(`R ${who} landing`, await mainLines(q, 2));
        if ((await mainLines(q, 1))[0]?.startsWith('İdarə paneli')) {
          show(`R ${who} head`, await headRead(q));
          show(`R ${who} hero`, (await hero(q))?.cards.map((c) => c.text));
        } else {
          // The logo / brand in the header: does it lead to the dashboard, and does the guard move the user back?
          const logo = q.locator('header').locator('img, svg').first();
          await logo.click().catch(() => {}); await wait(q, 900);
          show(`R ${who} after logo`, { main: await mainLines(q, 2), toasts: await toasts(q) });
        }
        await q.context().close();
      });
    }
  }
} catch (e) {
  console.log('ERR', String(e).slice(0, 600));
}
await browser.close();
