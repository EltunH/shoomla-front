// Gate BG3 round 1, checker A: LF2 live trees on the app (docs/inventory/drafts/land-live-trees-lf2.md). Quba list
// (KPI, ledger / cards, summaries), detail «Ölçü» f1k1 / f1k2 / f2k4 / f2k3, a loss voided on f1k1 read back on the
// list (B-10), «Bütün bağlar», roles and the other demo orchards. Based on scripts/parity/s3-lf/lf2-app.mjs.
// Usage: node scripts/parity/gates/bg3/A/A-lf2-app.mjs [width]
import { openApp } from '../../../proto.mjs';
import { launch } from '../lock.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const wait = (p, ms = 700) => p.waitForTimeout(ms);
const step = async (tag, fn) => { try { await fn(); } catch (e) { show(`${tag} FAILED`, String(e).split('\n')[0]); } };
const spa = async (p, path) => {
  await p.evaluate((to) => { history.pushState({}, '', to); dispatchEvent(new PopStateEvent('popstate')); }, path);
  await p.waitForLoadState('networkidle');
  await wait(p, 1300);
};
async function farm(p, name) {
  await p.locator('button[aria-label^="Bağ seçimi"]').first().click();
  await wait(p, 300);
  await p.getByRole('menuitemradio', { name: new RegExp(`^${name}`) }).click();
  await wait(p, 1300);
}
const kpis = (p) => p.evaluate(() => {
  const label = [...document.querySelectorAll('p,span')].find((s) => s.innerText.trim() === 'Ümumi ağac');
  const grid = label?.closest('.grid');
  const st = label && getComputedStyle(label);
  return grid ? { label: `${st.fontSize} ${st.fontWeight} ${st.color}`, cards: [...grid.children].map((c) => c.innerText.replace(/\n/g, ' | ')) } : null;
});
const ledger = (p) => p.evaluate(() => {
  const table = [...document.querySelectorAll('[role=table]')].find((e) => e.offsetParent);
  if (!table) return null;
  const heads = [...table.querySelectorAll('[role=columnheader]')];
  const tr = heads.find((h) => /^AĞAC/i.test(h.innerText.trim()));
  const hs = tr && getComputedStyle(tr);
  const head = `${heads.slice(0, 8).map((h) => h.innerText.trim()).join(' / ')} | tree head ${hs?.fontSize} ${hs?.fontWeight} ${hs?.color} ${hs?.textAlign} title ${tr?.title || '-'}`;
  const rows = [...table.querySelectorAll('[role=row]')].filter((r) => r.querySelector('a')).map((r) => {
    const cells = [...r.querySelectorAll('[role=cell]')];
    const tree = cells[5];
    const cap = tree?.querySelector('span');
    const c = cap && getComputedStyle(cap), b = tree?.getBoundingClientRect(), tc = tree && getComputedStyle(tree);
    return `${cells[0]?.innerText.trim()} | ${cells[3]?.innerText.trim()} · ${cells[4]?.innerText.trim()} · ${tree?.innerText.replace(/\n/g, ' / ')} (${tc?.fontSize} ${tc?.fontWeight} ${tc?.color} ${tc?.textAlign})${cap ? ` | cap ${c.fontSize} ${c.fontWeight} ${c.color}` : ''} | cell ${Math.round(b.width)}x${Math.round(b.height)} | row ${Math.round(r.getBoundingClientRect().height)}`;
  });
  const summaries = [...table.querySelectorAll('span')].filter((s) => / ha · .* ağac$/.test(s.innerText.trim()) && s.children.length === 0).map((s) => s.innerText.trim());
  return { head, rows, summaries };
});
const cards = (p) => p.evaluate(() => [...document.querySelectorAll('main li a')].filter((a) => a.offsetParent).map((a) => {
  const chips = a.lastElementChild;
  return `${a.innerText.split('\n')[0]} | ${[...(chips?.children ?? [])].map((c) => `${c.innerText.trim()} (${getComputedStyle(c).fontSize} ${getComputedStyle(c).fontWeight} ${getComputedStyle(c).color})`).join(' · ')} | ${Math.round(a.getBoundingClientRect().width)}x${Math.round(a.getBoundingClientRect().height)}`;
}));
const phoneSummaries = (p) => p.evaluate(() => [...document.querySelectorAll('main span')].filter((s) => s.offsetParent && / ha · .* ağac$/.test(s.innerText.trim()) && s.children.length === 0).map((s) => s.innerText.trim()));
const size = (p) => p.evaluate(() => {
  const dt = [...document.querySelectorAll('dt')].find((e) => e.innerText.trim() === 'Ölçü');
  return dt?.nextElementSibling?.innerText.trim() ?? null;
});
const list = async (p, tag) => {
  show(`${tag} KPI`, await kpis(p));
  if (width >= 820) show(`${tag} ledger`, await ledger(p));
  else { show(`${tag} cards`, (await cards(p)).slice(0, 10)); show(`${tag} summaries`, await phoneSummaries(p)); }
  show(`${tag} scrollWidth`, await p.evaluate(() => document.documentElement.scrollWidth));
};

const browser = await launch();
try {
  const p = await openApp(browser, '/orchards', width);
  await step('B-1 Quba list', async () => { await spa(p, '/orchards'); await list(p, 'B-1 Quba'); });
  for (const id of ['f1k2', 'f1k1', 'f1k3', 'f1k4']) {
    await step(`detail ${id}`, async () => { await spa(p, `/orchards/${id}`); show(`detail ${id} Ölçü`, await size(p)); });
  }
  await step('B-10 void loss', async () => {
    await spa(p, '/orchards/f1k1?row=61');
    const card = p.getByTestId('row-card');
    await card.getByRole('button', { name: /^Yanlış yazılmış itki qeydini sil/ }).first().click();
    await wait(p, 600);
    const dialog = p.getByRole('dialog', { name: 'İtki qeydi ləğv edilsin?' });
    await dialog.getByRole('textbox').fill('say səhv yazılıb');
    await dialog.getByRole('button', { name: 'Ləğv et' }).click();
    await wait(p, 1500);
    show('B-10 detail Ölçü after void', await size(p));
    await spa(p, '/orchards');
    await list(p, 'B-10 Quba after void');
  });
  await step('Şamaxı', async () => {
    await spa(p, '/orchards');
    await farm(p, 'Şamaxı');
    await list(p, 'Şamaxı');
    for (const id of ['f2k4', 'f2k3']) { await spa(p, `/orchards/${id}`); show(`detail ${id} Ölçü`, await size(p)); }
  });
  await step('B-8 Bütün bağlar', async () => {
    await spa(p, '/orchards');
    await farm(p, 'Bütün bağlar');
    await list(p, 'B-8 all');
  });
  await p.context().close();

  for (const [email, tag] of [['yeni@shoomla.az', 'B-7 Test'], ['aqronom@shoomla.az', 'B-12 Aqronom'], ['baxis@shoomla.az', 'B-12 Baxış'], ['muhasib@shoomla.az', 'B-12 Mühasib'], ['sezon@shoomla.az', 'sezon'], ['teskilat@shoomla.az', 'teskilat']]) {
    const r = await openApp(browser, '/orchards', width, 900, email);
    await step(tag, async () => {
      await spa(r, '/orchards');
      show(`${tag} KPI`, (await kpis(r))?.cards);
      if (width >= 820) { const l = await ledger(r); show(`${tag} summaries`, l?.summaries); show(`${tag} rows`, l?.rows.slice(0, 4).map((x) => x.split(' (')[0])); }
      else show(`${tag} summaries`, await phoneSummaries(r));
    });
    await r.context().close();
  }
} finally {
  await browser.close();
}
