// Group BW slice BW5 (docs/inventory/drafts/bw5-subicare.md S-1, S-2, S-13, S-18): the prototype's kvartal wizard
// tenure select on Quba Bağı with the owner's data: its options (P:12903), and on «İcarə» the fields the lease panel shows
// (P:5427, P:13073) that «Subicarə» copies, with the select / panel geometry and page overflow. Read-only (no save).
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-bw/bw5-proto.mjs [width]
import { chromium, openProto, protoNav } from '../a3-pl/gate/h.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const wait = (p, ms = 500) => p.waitForTimeout(ms);

const tenureSelect = (p) =>
  p.locator('select').filter({ has: p.locator('option', { hasText: /^Mülkiyyət$/ }) }).first();

const read = (p) =>
  p.evaluate(() => {
    const sel = [...document.querySelectorAll('select')].find((s) =>
      [...s.options].some((o) => o.text.trim() === 'Mülkiyyət'),
    );
    const box = (e) => {
      const r = e.getBoundingClientRect();
      return `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`;
    };
    // The wizard container: the nearest ancestor that scrolls or is the drawer card.
    let card = sel;
    while (card && card.parentElement && !/agri-drawer|agri-modal/.test(card.className || '')) card = card.parentElement;
    const scope = card ?? document.body;
    const labels = [...scope.querySelectorAll('label, div, span')]
      .filter((e) => e.offsetParent && e.children.length === 0 && e.innerText.trim())
      .map((e) => e.innerText.trim())
      .filter((t) => t.length < 60);
    const panelTitle = [...scope.querySelectorAll('div, span')].find(
      (e) => e.offsetParent && e.children.length === 0 && /^İCARƏ ŞƏRTLƏRİ|^İcarə şərtləri/i.test(e.innerText.trim()),
    );
    let panel = panelTitle;
    while (panel && getComputedStyle(panel).borderTopWidth === '0px') panel = panel.parentElement;
    return {
      options: sel ? [...sel.options].map((o) => o.text.trim()) : null,
      value: sel ? sel.options[sel.selectedIndex]?.text : null,
      select: sel ? box(sel) : null,
      selectsInScope: [...scope.querySelectorAll('select')]
        .filter((s) => s.offsetParent)
        .map((s) => [...s.options].map((o) => o.text.trim()).join(' / ')),
      panel: panel ? box(panel) : null,
      labels,
      overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    };
  });

try {
  const p = await openProto(browser, width);
  await protoNav(p, width, 'Bağlar & Torpaq');
  await wait(p, 800);
  // The owner data opens on Quba Bağı; the header overlay intercepts a pointer click, so the button is clicked in the page.
  show('farm', await p.evaluate(() => document.querySelector('header')?.innerText.match(/Quba Bağı|Şamaxı Bağı|Bütün bağlar/)?.[0] ?? null));
  await p.evaluate(() =>
    [...document.querySelectorAll('main button')].find((b) => /Yeni kvartal|Kvartal əlavə/.test(b.innerText))?.click(),
  );
  await wait(p, 900);
  const s1 = await read(p);
  show('S-1 options', s1.options);
  show('S-1 default', s1.value);
  show('S-1 select box', s1.select);
  show('S-1 overflow', s1.overflow);
  await tenureSelect(p).selectOption({ label: 'İcarə' });
  await wait(p, 600);
  const s2 = await read(p);
  show('S-2 İcarə labels', s2.labels);
  show('S-2 selects', s2.selectsInScope);
  show('S-2 panel box', s2.panel);
  show('S-2 overflow', s2.overflow);
  await tenureSelect(p).selectOption({ label: 'İcarə (pai)' });
  await wait(p, 600);
  const s3 = await read(p);
  show('İcarə (pai) panel box', s3.panel);
} finally {
  await browser.close();
}
