// Gate BG1a checker E: write controls of the seven catalogue tabs per role (BW8b roles, OQ-2 c «Bütün bağlar» view
// only). Read only: clicks nothing that writes. Usage: node scripts/parity/gates/bg1a/E-roles.mjs [width] [all]
// (`all`: the Sahib and teskilat@ after picking «Bütün bağlar»)
import { chromium, openApp } from '../../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const TABS = ['products', 'varieties', 'tasks', 'materials', 'units', 'losses', 'categories'];
const ALL = process.argv[3] === 'all';
const ROLES = ALL ? ['teskilat', 'sahib'] : ['teskilat', 'baxis', 'muhasib', 'menecer', 'aqronom', 'operator'];
const WRITE = /^(Yeni|Redaktə|Sil$|Əlavə|Deaktiv|Aktiv et|\+|Adı dəyiş|Rəng)/;

const go = async (p, path) => {
  await p.evaluate((to) => {
    window.history.pushState({}, '', to);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, path);
  await p.waitForTimeout(1300);
};

const browser = await chromium.launch();
try {
  for (const role of ROLES) {
    const page = await openApp(browser, '/registry/products', width, 900, `${role}@shoomla.az`);
    if (ALL) {
      await page.getByRole('button', { name: /Bağı|Bağ|bağlar/ }).first().click();
      await page.getByText('Bütün bağlar', { exact: true }).last().click();
      await page.waitForTimeout(1300);
    }
    const farm = await page
      .getByRole('button', { name: /Bağı|Bağ|bağlar/ })
      .first()
      .innerText()
      .catch(() => 'n/a');
    console.log(`== ${role} @${width} farm: ${farm.replace(/\n/g, ' ')}`);
    for (const tab of TABS) {
      await go(page, `/registry/${tab}`);
      const r = await page.evaluate((re) => {
        const rx = new RegExp(re);
        const vis = (e) => e.getClientRects().length > 0;
        const main = document.querySelector('main') ?? document.body;
        const writes = [...main.querySelectorAll('button, a[role=button]')]
          .filter(vis)
          .map((b) => (b.getAttribute('aria-label') || b.innerText || '').trim())
          .filter((n) => rx.test(n));
        const switches = [...main.querySelectorAll('[role=switch]')].filter(vis);
        const rows = [...main.querySelectorAll('table tbody tr, [aria-label="Siyahının qeydləri"] li')].filter(vis);
        return {
          url: location.pathname,
          h1: (document.querySelector('h1')?.innerText || '').trim(),
          rows: rows.length,
          writes: [...new Set(writes)].slice(0, 8),
          writeCount: writes.length,
          switches: switches.length,
          switchesEnabled: switches.filter((s) => !s.disabled && s.getAttribute('aria-disabled') !== 'true').length,
          firstRow: rows[0]?.innerText.replace(/\s+/g, ' ').slice(0, 90) ?? null,
        };
      }, WRITE.source);
      console.log(`${tab}: ${JSON.stringify(r)}`);
    }
    await page.context().close();
  }
} finally {
  await browser.close();
}
