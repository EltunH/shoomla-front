// Gate FW-01a (round 1), prototype side: Sahə işləri journal under «Bütün bağlar» with the owner data.
// One in-memory pending probe on QA-SEZON (clone of Sİ-095, owner file not written) gives a second-orchard row with
// «Tamamla» / ✕. Checks: fresh default chip, kvartal options, filters kept across a farm switch, «Yeni iş qeydi» orchard,
// detail / Tamamla / cancel on the second-orchard probe.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/fw/gate-fw01a/proto.mjs [width]
import { chromium, openProto, show } from '../../a3-sz/gate-s1/lib.mjs';
import { protoFarm, protoNav } from '../../a3-pl/gate/h.mjs';

const width = Number(process.argv[2] ?? 1280);
const today = new Date();
const dmy = `${String(today.getDate()).padStart(2, '0')}.${String(today.getMonth() + 1).padStart(2, '0')}.${today.getFullYear()}`;
const mutate = (u) => {
  const src = u.fwList.find((w) => w.docNo === 'Sİ-095');
  u.fwList.unshift({ ...src, id: 'gate-probe', docNo: 'Sİ-996', date: dmy, status: 'gözləyir', actual: '', phiKen: undefined, sortSplit: undefined, actualQty: undefined, plan: 'gate probe QA-SEZON' });
};

const card = (p) =>
  p.evaluate(() => {
    const c = [...document.querySelectorAll('div')].find((d) => d.firstElementChild && /Sahə işləri jurnalı/.test(d.firstElementChild.innerText || '') && d.querySelector('table'));
    if (!c) return null;
    const hdr = c.firstElementChild;
    const sels = [...hdr.querySelectorAll('select')];
    return {
      dates: [...hdr.querySelectorAll('input[type=date]')].map((i) => i.value),
      search: hdr.querySelector('input[placeholder^="axtar"]')?.value,
      selects: sels.map((s) => s.value),
      kvOpts: [...(sels[0]?.options ?? [])].map((o) => o.text),
      chips: [...hdr.querySelectorAll('span')].filter((s) => / qeyd$/.test(s.innerText.trim())).map((s) => s.innerText.trim()),
      rows: [...c.querySelectorAll('tbody tr')].map((r) => [...r.children].slice(0, 3).map((td) => td.innerText.split('\n')[0]).join(' | ')),
      empty: /Seçilmiş aralıqda qeyd yoxdur/.test(c.innerText),
    };
  });
/** Text of the topmost fixed overlay (modal), lines trimmed. */
const overlay = (p) =>
  p.evaluate(() => {
    const fx = [...document.querySelectorAll('body *')].filter((e) => getComputedStyle(e).position === 'fixed' && e.getClientRects().length && e.innerText && e.innerText.length > 30);
    const top = fx.at(-1);
    return top ? top.innerText.split('\n').map((t) => t.trim()).filter(Boolean).slice(0, 60) : null;
  });
const closeOverlay = async (p) => {
  await p.keyboard.press('Escape');
  await p.waitForTimeout(300);
  for (const name of [/^Bağla$/, /^İmtina$/, /^Geri$/]) {
    const b = p.getByRole('button', { name }).last();
    if (await b.isVisible().catch(() => false)) { await b.click().catch(() => {}); await p.waitForTimeout(300); }
  }
  await p.evaluate(() => { const x = [...document.querySelectorAll('button')].filter((b) => b.getClientRects().length && (b.title === 'Bağla' || b.getAttribute('aria-label') === 'Bağla')).at(-1); x?.click(); });
  await p.waitForTimeout(300);
};
const sel = (p, n) => p.locator('select').filter({ has: p.locator('option', { hasText: /Bütün (kvartallar|statuslar|iş qrupları)/ }) }).nth(n);

const browser = await chromium.launch();
try {
  const p = await openProto(browser, width, { mutate, noNav: true });
  p.on('dialog', (d) => d.dismiss());
  await protoNav(p, width, 'Sahə işləri');
  await protoFarm(p, 'Bütün bağlar');
  const a = await card(p);
  show('P1 all farms fresh default', { dates: a.dates, chips: a.chips, rows: a.rows.length, first: a.rows.slice(0, 4) });
  show('P2 kvartal options (order)', a.kvOpts);
  // filters kept across a farm switch?
  await sel(p, 1).selectOption('tamamlandı');
  await p.waitForTimeout(300);
  show('P3 all + status tamamlandı', (await card(p)).chips);
  await protoFarm(p, 'Quba Bağı');
  const q = await card(p);
  show('P4 after switch to Quba: filter values / chip', { dates: q.dates, selects: q.selects, chips: q.chips });
  await protoFarm(p, 'Bütün bağlar');
  await sel(p, 1).selectOption('');
  await sel(p, 0).selectOption('Gilas bağı · 1-ci kvartal');
  await p.waitForTimeout(300);
  show('P5 all + kvartal «Gilas bağı · 1-ci kvartal» (QA-SEZON only)', (await card(p)).chips);
  await protoFarm(p, 'Quba Bağı');
  const q2 = await card(p);
  show('P6 after switch to Quba: kvartal value / options / chip / empty', { kv: q2.selects[0], kvOpts: q2.kvOpts.length, chips: q2.chips, rows: q2.rows.length, empty: q2.empty });
  await p.getByRole('button', { name: 'Təmizlə', exact: true }).click();
  await protoFarm(p, 'Bütün bağlar');
  await p.waitForTimeout(300);
  // search across orchards
  const s = p.getByPlaceholder('axtar: sənəd №, iş, kvartal, briqada…');
  for (const v of ['Sİ-09', 'QA-S Yığımçılar', 'gate probe']) {
    await s.fill(v);
    await p.waitForTimeout(300);
    const c = await card(p);
    show(`P7 search «${v}»`, { chips: c.chips, rows: c.rows.slice(0, 3) });
  }
  await s.fill('');
  await p.waitForTimeout(300);
  // second-orchard probe row: detail, Tamamla, cancel
  const probe = p.locator('tbody tr', { hasText: 'Sİ-996' });
  show('P8 probe row', await probe.innerText().then((t) => t.split('\n').filter(Boolean)));
  await probe.locator('td').nth(1).click();
  await p.waitForTimeout(600);
  show('P9 detail text', await overlay(p));
  await closeOverlay(p);
  await probe.getByRole('button', { name: /Tamamla/ }).click();
  await p.waitForTimeout(700);
  show('P10 Tamamla modal', await overlay(p));
  await closeOverlay(p);
  await probe.locator('button[title^="Səhər planını"]').click();
  await p.waitForTimeout(600);
  show('P10b cancel modal', await overlay(p));
  await closeOverlay(p);
  // «Yeni iş qeydi» under «Bütün bağlar»
  await p.getByRole('button', { name: 'Yeni iş qeydi' }).click();
  await p.waitForTimeout(700);
  show('P11 drawer «Bağ»', await p.evaluate(() => {
    const s = [...document.querySelectorAll('select')].find((x) => [...x.options].some((o) => o.text === 'Quba Bağı') && [...x.options].some((o) => o.text === 'QA-SEZON'));
    return s ? { value: s.options[s.selectedIndex]?.text, disabled: s.disabled, opts: [...s.options].map((o) => o.text) } : null;
  }));
} finally {
  await browser.close();
}
