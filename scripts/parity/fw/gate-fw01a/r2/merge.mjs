// Gate FW-01a round 2, app: equal kvartal names on two orchards (P:11009 merge). The seed's Şamaxı Bağı calls its
// kvartals «Parsel», so no name is shared; this run sets Şamaxı's term to the default in the in-page mock before the
// field-work screen reads it, then checks the merged option, its filter, and a switch to each orchard.
// Usage: node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs scripts/parity/fw/gate-fw01a/r2/merge.mjs [width]
import { chromium, openApp, show } from '../../../a3-sz/gate-s1/lib.mjs';

const width = Number(process.argv[2] ?? 1280);
async function farm(p, name) {
  await p.locator('button[aria-label^="Bağ seçimi:"]').click();
  await p.waitForTimeout(300);
  await p.getByRole('menuitemradio', { name: new RegExp(`^${name}`) }).click();
  await p.waitForTimeout(1200);
}
const state = (p) =>
  p.evaluate(() => {
    const c = [...document.querySelectorAll('section')].find((s) => /Sahə işləri jurnalı/.test(s.querySelector('h2')?.innerText ?? ''));
    const s = c.querySelector('select');
    return {
      kv: s.options[s.selectedIndex]?.text,
      opts: [...s.options].map((o) => o.text),
      chip: [...c.firstElementChild.querySelectorAll('span')].map((x) => x.innerText.trim()).filter((t) => / qeyd$/.test(t)),
      rows: [...c.querySelectorAll('tbody tr')].map((r) => `${r.children[0].innerText.split('\n')[1]} ${r.children[2].innerText.split('\n')[0]}`),
    };
  });

const browser = await chromium.launch();
try {
  const p = await openApp(browser, width, 'sahib@shoomla.az', '/dashboard');
  const changed = await p.evaluate(async () => {
    const url = performance.getEntriesByType('resource').map((e) => e.name).find((n) => /\/src\/mocks\/fixtures\.ts/.test(n));
    const mod = await import(new URL(url).pathname + new URL(url).search);
    mod.FARM_SETTINGS.f2.terminologyL2 = null;
    return { url, f2: mod.FARM_SETTINGS.f2.terminologyL2 };
  });
  show('E0 mock change', changed);
  // a Şamaxı line on «Alma bağı · 1-ci kvartal», the name Quba's lines also carry
  await farm(p, 'Şamaxı Bağı');
  // client-side route change (the 390 nav is behind the menu; a reload would reset the in-page mock)
  await p.evaluate(() => { history.pushState({}, '', '/field-work'); dispatchEvent(new PopStateEvent('popstate')); });
  await p.waitForTimeout(1500);
  await p.getByRole('button', { name: 'Yeni iş qeydi' }).click();
  const d = p.getByRole('dialog', { name: 'Yeni əməliyyat' });
  await d.waitFor();
  const kv = d.getByRole('combobox', { name: 'kvartal seçin' }).first();
  await kv.click();
  show('E0b Şamaxı drawer choices', await kv.locator('..').getByRole('option').allInnerTexts());
  await kv.locator('..').getByRole('option', { name: 'Alma bağı · 1-ci kvartal' }).first().click();
  const task = d.getByRole('combobox', { name: 'iş növü seçin' }).first();
  await task.click();
  await task.locator('..').getByRole('option', { name: 'Budama' }).first().click();
  await d.getByLabel('Səhər planı — nə görüləcək (təsvir)').first().fill('gate r2 merge');
  await d.getByRole('button', { name: 'Yadda saxla' }).click();
  await p.waitForTimeout(2500);
  show('E0c drawer open after save', await d.isVisible());
  await farm(p, 'Bütün bağlar');
  await p.getByRole('button', { name: 'Təmizlə', exact: true }).click().catch(() => {});
  await p.waitForTimeout(600);
  const a = await state(p);
  show('E1 merged options', a.opts);
  show('E1b Şamaxı rows', a.rows.filter((r) => /Sİ-013|Sİ-030|Sİ-032/.test(r)));
  const shared = 'Alma bağı · 1-ci kvartal';
  await p.locator('main section select').first().selectOption(shared);
  await p.waitForTimeout(700);
  show(`E2 all + «${shared}»`, await state(p));
  await farm(p, 'Quba Bağı');
  show('E3 → Quba', await state(p));
  await farm(p, 'Şamaxı Bağı');
  show('E4 → Şamaxı', await state(p));
} finally {
  await browser.close();
}
