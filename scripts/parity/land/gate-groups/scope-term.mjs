// Gate land-row-groups round 1: which level-3 term the kvartal detail's «Seksiya» text and chips use when the farm
// scope is not the parcel's own farm (f2 has the tenant term «Blok»): scope f2 (own), «Bütün bağlar», f1.
// Usage: node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs scripts/parity/land/gate-groups/scope-term.mjs [width]
import { chromium, openApp } from '../../a3-sz/gate-s1/lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
try {
  for (const scope of ['f2', 'all', 'f1']) {
    const p = await openApp(browser, width, 'sahib@shoomla.az', '/dashboard');
    await p.evaluate(async (scope) => {
      const url = performance.getEntriesByType('resource').map((e) => e.name).find((n) => n.includes('/farm-scope/store/useFarmScopeStore'));
      const { useFarmScopeStore } = await import(url);
      useFarmScopeStore.getState().select(scope);
      history.pushState({}, '', '/orchards/f2k4');
      dispatchEvent(new PopStateEvent('popstate'));
    }, scope);
    await p.waitForTimeout(2000);
    const out = await p.evaluate(() => {
      const dd = [...document.querySelectorAll('main dt')].find((e) => /^(Seksiya|Blok)$/.test(e.innerText.trim()));
      return {
        url: location.pathname,
        label: dd?.innerText ?? null,
        value: dd?.nextElementSibling?.innerText ?? null,
        chips: [...document.querySelectorAll('[data-row-groups] li')].map((li) => li.innerText),
        heading: document.querySelector('main h1, main h2')?.innerText ?? null,
        scopeButton: document.querySelector('header button')?.innerText?.slice(0, 40) ?? null,
      };
    });
    console.log(`scope ${scope}: ${JSON.stringify(out)}`);
    await p.context().close();
  }
} finally {
  await browser.close();
}
