// Gate BG3 round 1, checker A: leftovers on the app. LF1 T-1 (toggle on the empty orchard, yeni@); detail-cells Q115 b
// («Bu sezon su» a link only for roles with the irrigation module) for each view role on f1k2; B-46 the empty timeline
// filter on f2k3 (Şamaxı). Usage: node scripts/parity/gates/bg3/A/A-extra-app.mjs [width]
import { openApp } from '../../../proto.mjs';
import { launch } from '../lock.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const step = async (tag, fn) => { try { await fn(); } catch (e) { show(`${tag} FAILED`, String(e).split('\n')[0]); } };
const settle = (p, ms = 2500) => p.waitForTimeout(ms);
const season = (p) => p.evaluate(() => {
  const dt = [...document.querySelectorAll('dt')].find((e) => e.innerText.trim() === 'Bu sezon su');
  const dd = dt?.nextElementSibling;
  return dd ? `${dd.innerText.replace(/\n/g, ' | ')} | link ${dd.querySelector('a')?.getAttribute('href') ?? 'none'}` : 'no cell';
});

const browser = await launch();
try {
  await step('T-1 yeni@', async () => {
    const p = await openApp(browser, '/orchards', width, 900, 'yeni@shoomla.az');
    await settle(p);
    show('T-1 yeni@ toggle', await p.evaluate(() => {
      const label = [...document.querySelectorAll('span')].find((s) => s.offsetParent && /^TERM.NOLOG.YA$/i.test(s.innerText.trim()));
      return label ? [...label.parentElement.children].map((e) => `${e.tagName} ${e.innerText.trim()}`) : null;
    }));
    show('T-1 yeni@ first lines', await p.evaluate(() => document.querySelector('main').innerText.split('\n').filter(Boolean).slice(0, 8)));
    await p.context().close();
  });
  for (const email of ['sahib@shoomla.az', 'menecer@shoomla.az', 'baxis@shoomla.az', 'muhasib@shoomla.az', 'aqronom@shoomla.az']) {
    await step(`Q115 ${email}`, async () => {
      const p = await openApp(browser, '/orchards/f1k2', width, 900, email);
      await settle(p);
      show(`Q115 ${email} f1k2`, await season(p));
      await p.context().close();
    });
  }
  await step('B-46 f2k3', async () => {
    const p = await openApp(browser, '/orchards', width, 900, 'sahib@shoomla.az');
    await settle(p, 1500);
    await p.locator('button[aria-label^="Bağ seçimi"]').first().click(); await settle(p, 300);
    await p.getByRole('menuitemradio', { name: /^Şamaxı/ }).click(); await settle(p, 1200);
    await p.evaluate(() => { history.pushState({}, '', '/orchards/f2k3'); dispatchEvent(new PopStateEvent('popstate')); });
    await settle(p);
    await p.locator('[data-timeline] button[aria-expanded]').click(); await settle(p, 800);
    show('B-46 chips', await p.evaluate(() => [...document.querySelectorAll('[data-timeline] button[aria-pressed]')].map((x) => x.innerText)));
    const chip = p.locator('[data-timeline] button[aria-pressed]').filter({ hasText: 'Sahə işləri' });
    await chip.click(); await settle(p, 1000);
    show('B-46 after Sahə işləri', await p.evaluate(() => {
      const b = document.querySelector('[data-timeline]');
      const e = b.querySelector('p');
      return { rows: b.querySelectorAll('li').length, empty: e ? `${e.innerText} ${getComputedStyle(e).fontSize} ${getComputedStyle(e).color} pad ${getComputedStyle(e).padding}` : null };
    }));
    await p.context().close();
  });
} finally {
  await browser.close();
}
