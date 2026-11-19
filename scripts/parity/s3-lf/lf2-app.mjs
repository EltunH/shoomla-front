// S3 group LF slice LF2, app side (docs/inventory/drafts/land-live-trees-lf2.md B-1 .. B-12): live trees next to the
// capacity on http://localhost:5173 (MSW mock). Quba list (KPI, ledger header and rows, summaries; phone cards below
// 820), the kvartal details (full f1k2, partial f1k1, unplanted f2k4), «Bütün bağlar», the empty «Test Bağı» (yeni@),
// Aqronom, and a loss voided on the f1k1 row card (B-10) read back on the list inside the SPA (no reload: the mock
// state lives in the page). Also the plantings screen's tree figures for the same orchard.
// Usage: node scripts/parity/s3-lf/lf2-app.mjs [width]
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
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
const lines = (p, n = 400) => p.evaluate((n) => (document.querySelector('main') ?? document.body).innerText.split('\n').map((t) => t.trim()).filter(Boolean).slice(0, n), n);
const kpis = (p) => p.evaluate(() => {
  const label = [...document.querySelectorAll('span')].find((s) => s.innerText.trim() === 'Ümumi ağac' || s.innerText.trim() === 'Ağac (tutum)');
  const grid = label?.closest('.grid');
  return grid ? [...grid.children].map((c) => c.innerText.replace(/\n/g, ' | ')) : null;
});
const ledger = (p) => p.evaluate(() => {
  const table = [...document.querySelectorAll('[role=table]')].find((e) => e.offsetParent);
  if (!table) return null;
  const head = [...table.querySelectorAll('[role=columnheader]')].slice(0, 8).map((h) => `${h.innerText.trim()}${h.title ? ` [title ${h.title}]` : ''}`);
  const rows = [...table.querySelectorAll('[role=row]')].filter((r) => r.querySelector('a')).map((r) => {
    const cells = [...r.querySelectorAll('[role=cell]')];
    const tree = cells[5];
    const cap = tree?.querySelector('span');
    const c = cap && getComputedStyle(cap), b = tree?.getBoundingClientRect();
    return `${cells[0]?.innerText.trim()} | ${cells[3]?.innerText.trim()} · ${cells[4]?.innerText.trim()} · ${tree?.innerText.replace(/\n/g, ' / ')}${cap ? ` | cap ${c.fontSize} ${c.fontWeight} ${c.color}` : ''} | cell ${Math.round(b.width)}x${Math.round(b.height)} | row ${Math.round(r.getBoundingClientRect().height)}`;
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
  else { show(`${tag} cards`, await cards(p)); show(`${tag} summaries`, await phoneSummaries(p)); }
  show(`${tag} hint titles`, await p.evaluate(() => [...document.querySelectorAll('[title]')].map((e) => e.title).filter((t) => /Tutum|tutum/.test(t))));
};

const p = await openApp(browser, '/orchards', width);
try {
  await step('B-1 Quba list', async () => { await spa(p, '/orchards'); await list(p, 'B-1 Quba'); });
  for (const id of ['f1k2', 'f1k1']) {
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
  await step('plantings reader', async () => {
    await spa(p, '/plantings');
    show('plantings tree lines', (await lines(p)).filter((t) => /ağac/i.test(t)).slice(0, 12));
  });
  await step('Şamaxı', async () => {
    await spa(p, '/orchards');
    await farm(p, 'Şamaxı');
    await list(p, 'Şamaxı');
    await spa(p, '/orchards/f2k4');
    show('detail f2k4 Ölçü', await size(p));
    await spa(p, '/orchards/f2k3');
    show('detail f2k3 Ölçü', await size(p));
  });
  await step('B-8 Bütün bağlar', async () => {
    await spa(p, '/orchards');
    await farm(p, 'Bütün bağlar');
    await list(p, 'B-8 all');
  });
} finally {
  await p.context().close();
}

for (const [email, tag] of [['yeni@shoomla.az', 'B-7 Test'], ['aqronom@shoomla.az', 'B-12 Aqronom'], ['sezon@shoomla.az', 'QA-SEZON']]) {
  const r = await openApp(browser, '/orchards', width, 900, email);
  await step(tag, async () => { await spa(r, '/orchards'); show(`${tag} KPI`, await kpis(r)); if (width >= 820) show(`${tag} summaries`, (await ledger(r))?.summaries); else show(`${tag} summaries`, await phoneSummaries(r)); });
  await r.context().close();
}
await browser.close();
