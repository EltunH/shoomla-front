// Group AG inventory AG1 (route, nav, roles, banner, head, empty state, footer; map `wiki/prototype/Agronomy Logic.md`
// §1, §2, §5 empty, §11 footer), live on the prototype: the nav item, the shell head, the view head («Açıq: N», «N
// gecikmiş», «+ Tövsiyə yaz») with its styles, the empty block, the footer, the read-only banner, the Tab order, the bell
// and the header search per role, at one width. Roles and orchards beyond this: `ag0-agronomy-proto-*-roles.txt`.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/ag/ag1-agronomy-shell-proto.mjs [width] > scripts/parity/ag/out/ag1-agronomy-shell-proto-<width>.txt
import { chromium, LOGINS, openAs, nav, farm, show, wait } from '../s3-lf/lf-lib.mjs';
import { defS, tabWalk } from './ag-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const step = async (tag, fn) => { try { await fn(); } catch (e) { show(`${tag} FAILED`, String(e).split('\n')[0]); } };

/** The view head, the empty block, the footer, the banner and the shell head above the view. */
const shell = (p) =>
  p.evaluate(() => {
    const v = __view();
    if (!v) return null;
    // The deepest div whose whole text matches (document order: an ancestor comes before its descendants).
    const leaf = (re) => [...v.querySelectorAll('div')].filter((d) => re.test(d.innerText.trim())).at(-1);
    const row = v.firstElementChild;
    const add = [...row.querySelectorAll('button')].find((b) => b.innerText.includes('Tövsiyə yaz'));
    const empty = [...v.querySelectorAll('div')].find((d) => getComputedStyle(d).borderTopStyle === 'dashed');
    const footer = v.lastElementChild;
    const bannerText = [...document.querySelectorAll('main *')].filter((e) => (e.innerText || '').trim().startsWith('Bu modulda rolunuz yalnız baxışdır')).at(-1);
    let banner = bannerText;
    while (banner && getComputedStyle(banner).backgroundColor === 'rgba(0, 0, 0, 0)' && banner !== document.body) banner = banner.parentElement;
    const main = document.querySelector('main');
    return {
      shellAbove: [...main.querySelectorAll('h1,h2')].map(__S).concat([...main.querySelectorAll('*')].filter((e) => e.children.length === 0 && getComputedStyle(e).fontSize === '22px' && e.offsetParent).map(__S)),
      mainFirstLines: main.innerText.split('\n').map((t) => t.trim()).filter(Boolean).slice(0, 3),
      view: __S(v),
      row: __S(row),
      title: __S(leaf(/^Aqronom tövsiyələri$/)),
      sub: __S(leaf(/^Açıq: /)),
      pill: __S(leaf(/^\d+ gecikmiş$/)),
      add: __S(add),
      empty: empty ? { block: __S(empty), icon: __S(empty.querySelector('svg')), t1: __S(leaf(/^Hələ tövsiyə yoxdur$/)), t2: __S(leaf(/^Aqronom sahəni gəzib/)) } : null,
      search: !!v.querySelector('input'),
      feed: v.innerText.includes('Müşahidə lenti'),
      footer: { box: __S(footer), icon: __S(footer.querySelector('svg')), span: __S(footer.querySelector('span')) },
      banner: bannerText ? { text: __S(bannerText), box: __S(banner), aboveView: bannerText.getBoundingClientRect().y < v.getBoundingClientRect().y } : null,
      docW: document.documentElement.scrollWidth,
    };
  });

/** The bell and the header search (outside main) after typing a query. */
const header = async (p) => {
  const bell = await p.evaluate(() => [...document.querySelectorAll('svg.lucide-bell, svg.lucide-bell-ring')].filter((s) => s.getBoundingClientRect().width > 0 && !s.closest('main')).map((s) => __S(s.closest('button') ?? s)));
  const box = p.locator('input:visible').filter({ hasNot: p.locator('xpath=ancestor::main') });
  const inputs = await p.evaluate(() => [...document.querySelectorAll('input')].filter((i) => i.offsetParent && !i.closest('main')).map((i) => i.placeholder));
  let hits = null;
  if (inputs.length) {
    const first = p.locator('input:visible').first();
    if (!(await first.evaluate((i) => !!i.closest('main')))) {
      await first.fill('AQ-00'); await wait(p, 600);
      hits = await p.evaluate(() => [...document.querySelectorAll('body *')].filter((e) => e.offsetParent && !e.closest('main') && e.children.length === 0 && /AQ-0|tövsiyə/i.test(e.innerText || '')).map((e) => e.innerText.trim()).slice(0, 8));
      const none = await p.evaluate(() => [...document.querySelectorAll('body *')].filter((e) => e.offsetParent && !e.closest('main') && e.children.length === 0 && /tapılmadı|nəticə yoxdur/i.test(e.innerText || '')).map((e) => e.innerText.trim()).slice(0, 3));
      show('header search none-text', none);
      await first.fill(''); await wait(p, 300);
    }
  }
  return { bell, inputs, hits, boxes: await box.count() };
};

try {
  await step('S Sahib Quba', async () => {
    const p = await openAs(browser, width, LOGINS.sahib);
    await defS(p);
    if (width >= 820) show('N nav items', await p.evaluate(() => [...document.querySelectorAll('.agri-nav')].map((n, i) => `${i + 1} ${n.innerText.trim()} ${n.querySelector('svg')?.getAttribute('class') ?? ''}`)));
    show('S header Sahib', await header(p));
    await nav(p, width, 'Aqronomluq');
    await defS(p);
    show('S Quba', await shell(p));
    await step('T tab walk', async () => {
      await p.locator('main div', { hasText: /^Aqronom tövsiyələri$/ }).first().click();
      show('T Quba', await tabWalk(p, 12));
    });
    for (const n of ['QA-SEZON', 'Bütün bağlar', 'Test']) {
      await step(`F ${n}`, async () => { await farm(p, width, n); await wait(p, 500); await defS(p); show(`F ${n}`, await shell(p)); });
    }
    await step('T tab walk Test (empty)', async () => {
      await p.locator('main div', { hasText: /^Aqronom tövsiyələri$/ }).first().click();
      show('T Test', await tabWalk(p, 4));
    });
    await p.context().close();
  });
  for (const [who, email] of [['Mühasib test', LOGINS.muhasib], ['qa-aqronom', LOGINS.qaAqronom], ['qa-baxis', LOGINS.qaBaxis]]) {
    await step(`R ${who}`, async () => {
      const q = await openAs(browser, width, email);
      await defS(q);
      show(`R ${who} header`, await header(q));
      if (width < 820) {
        await q.locator('button:visible').first().click(); await wait(q, 500);
        show(`R ${who} nav 390`, (await q.locator('.agri-nav').allInnerTexts()).map((t) => t.trim()));
        await q.locator('.agri-nav', { hasText: 'Aqronomluq' }).click(); await wait(q, 900);
      } else {
        await nav(q, width, 'Aqronomluq');
      }
      await defS(q);
      show(`R ${who} view`, await shell(q));
      await q.context().close();
    });
  }
} catch (e) {
  console.log('ERR', String(e).slice(0, 600));
}
await browser.close();
