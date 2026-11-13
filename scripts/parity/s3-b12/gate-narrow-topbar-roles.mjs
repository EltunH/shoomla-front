// Gate F-B12-4/5 round 1: top bar per role, prototype or app, at the given widths: bell (present, box), avatar box and
// its group's start padding, the logo tile / mark, the search box, the user name block. Read-only.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b12/gate-narrow-topbar-roles.mjs proto|app <login,...> [width ...]
//   proto logins are the owner-data users (e.g. qa-operator@qa.az), app logins the demo users (e.g. operator@shoomla.az)
import { readFileSync } from 'node:fs';
import { chromium, PROTO_URL, openApp } from '../proto.mjs';

const side = process.argv[2];
if (!['proto', 'app'].includes(side)) throw new Error('first argument: proto or app');
const logins = (process.argv[3] ?? '').split(',').filter(Boolean);
const widths = process.argv.slice(4).map(Number);
const browser = await chromium.launch();
const seed = (() => {
  const data = JSON.parse(readFileSync(process.env.SHOOMLA_OWNER_DATA, 'utf8'));
  return Object.fromEntries(Object.entries(data).filter(([k]) => k !== '_export').map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)]));
})();

async function protoAs(email, width) {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  await context.addInitScript((seed) => {
    if (location.port !== '8090' || sessionStorage.getItem('__seeded')) return;
    for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v);
    sessionStorage.setItem('__seeded', '1');
  }, seed);
  const p = await context.newPage();
  await p.goto(PROTO_URL);
  if (email !== 'default') {
    await p.locator('input').first().fill(email);
    await p.locator('input[type=password]').fill('demo1234');
  }
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForTimeout(1500);
  return p;
}

try {
  for (const login of logins) {
    for (const width of widths.length ? widths : [1280, 820, 390]) {
      const p = side === 'proto' ? await protoAs(login, width) : await openApp(browser, '/dashboard', width, 900, login);
      await p.waitForTimeout(1000);
      const out = await p.evaluate(() => {
        const r1 = (v) => Math.round(v * 10) / 10;
        const box = (e) => {
          if (!e) return 'none';
          const b = e.getBoundingClientRect();
          return `x ${r1(b.x)} w ${r1(b.width)} h ${r1(b.height)}`;
        };
        const header = document.querySelector('header');
        const bell = header.querySelector('[title="Xəbərdarlıqlar"], [aria-label="Xəbərdarlıqlar"]');
        const all = [...header.querySelectorAll('*')];
        const avatar = all.find((e) => {
          const b = e.getBoundingClientRect();
          const rad = getComputedStyle(e).borderRadius;
          return b.width === 36 && b.height === 36 && (rad === '50%' || parseFloat(rad) >= 18 || /infinity/.test(rad));
        });
        const group = avatar?.parentElement;
        const nameEl = all.find((e) => e.children.length === 0 && /Şəfa|İstifadəçi|Operator|Aqronom|Mühasib|Menecer/.test(e.textContent) && e.closest('header') && e !== avatar);
        const search = header.querySelector('input');
        let searchBox = search;
        while (searchBox && searchBox.parentElement !== header) searchBox = searchBox.parentElement;
        return [
          `role text: ${(group?.innerText || group?.getAttribute('title') || '').replace(/\s+/g, ' ')} title «${group?.getAttribute('title') ?? avatar?.getAttribute('title') ?? ''}»`,
          `bell ${box(bell)} badge «${bell ? bell.innerText.trim() : ''}»`,
          `avatar ${box(avatar)} | group ${box(group)} padding-start ${group ? getComputedStyle(group).paddingInlineStart : '-'} gap ${group ? getComputedStyle(group).gap : '-'}`,
          `name block visible ${nameEl ? nameEl.offsetParent !== null && nameEl.getBoundingClientRect().width > 0 : 'none'}`,
          `search box ${box(searchBox && getComputedStyle(searchBox).display !== 'none' ? searchBox : null)} | input ${box(search && search.offsetParent ? search : null)}`,
          `header padding ${getComputedStyle(header).padding} gap ${getComputedStyle(header).gap} scrollWidth ${header.scrollWidth} doc ${document.documentElement.scrollWidth}`,
        ];
      });
      console.log(`${side} ${login} ${width}:\n  ${out.join('\n  ')}`);
      await p.context().close();
    }
  }
} finally {
  await browser.close();
}
