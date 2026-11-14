// Gate FW-19 group, land-kpi-label (owner Q119 a): the land KPI row in the app in az and en: grid height, each card's
// label text and height, the tree card hint. Read-only.
// Usage: node scripts/parity/fw19-gate/kpi-label.mjs <az|en> <login> <width ...>
import { chromium, APP_URL } from '../proto.mjs';

const [lang, login, ...ws] = process.argv.slice(2);
const browser = await chromium.launch();
try {
  for (const width of ws.map(Number)) {
    const context = await browser.newContext({ viewport: { width, height: 900 } });
    await context.addInitScript((l) => {
      localStorage.setItem('shoomla.language', JSON.stringify({ state: { language: l }, version: 1 }));
    }, lang);
    const p = await context.newPage();
    await p.goto(APP_URL + '/orchards');
    await p.locator('input[type=email], input[autocomplete=email], input[name=email]').first().fill(login);
    await p.locator('input[type=password]').first().fill('demo1234');
    await p.locator('button[type=submit]').first().click();
    await p.waitForLoadState('networkidle');
    await p.waitForTimeout(2500);
    const out = await p.evaluate(() => {
      const r1 = (v) => Math.round(v * 10) / 10;
      const label = [...document.querySelectorAll('main *')].find(
        (e) => e.children.length === 0 && /^(Ağac \(tutum\)|Trees \(capacity\))$/.test(e.textContent.trim()) && !e.closest('[role=table]'),
      );
      if (!label) return 'no KPI tree label';
      let grid = label;
      while (grid && getComputedStyle(grid).display !== 'grid') grid = grid.parentElement;
      const g = grid.getBoundingClientRect();
      const cards = [...grid.children].map((c) => {
        const first = [...c.querySelectorAll('*')].find((e) => e.children.length === 0 && e.textContent.trim());
        return `${first?.textContent.trim()} h${r1(first?.getBoundingClientRect().height ?? 0)} card h${r1(c.getBoundingClientRect().height)}`;
      });
      const card = [...grid.children].find((c) => c.contains(label));
      const hint = card.querySelector('[title]')?.getAttribute('title') ?? card.getAttribute('title') ?? '-';
      return `lang ${document.documentElement.lang}; grid h ${r1(g.height)}; ${cards.join(' / ')}; tree hint «${hint.slice(0, 70)}»`;
    });
    console.log(`${lang} ${login} ${width}: ${out}`);
    await context.close();
  }
} finally {
  await browser.close();
}
