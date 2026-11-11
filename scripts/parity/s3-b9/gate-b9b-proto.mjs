// S3 B9b gate round 1 (prototype side). Quba «Şaftalı · 2-ci kvartal» cut to 40 rows in this browser session
// (as proto-orphan.mjs), so its two «cərgə 1–50» Parsinka rows (100 000 + 100 000) are orphans (P:7972).
// Parts: look (390 sizes, Escape / outside click), flow (return 50, then the rest with an empty field), loss (loss 50,
// then the rest; Yararsız group; Ziyan journal row and detail), priced (the cut rows priced «7 ₼/ədəd»: loss text and
// Ziyan value), dec (0.5 and 0.0001), roles (Operator kamran@, Sahib «Bütün bağlar»).
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b9/gate-b9b-proto.mjs [width] [look|flow|loss|priced|dec|roles]
import { chromium, openFin, modal, toasts, show, finFarm, LOGINS } from '../fin-a/lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'look';
const browser = await chromium.launch();
const KV = 'u1783072692380';
const cut = (price) => (u) => {
  const kv = u.userKvartals[KV];
  kv.rows = 40;
  kv.rowGroups = [{ ...kv.rowGroups[0], count: 40 }];
  if (price) for (const r of u.userMaterials) if (r.kvId === KV) r.price = price;
};
async function open(opts = {}) {
  const p = await openFin(browser, width, { farm: opts.farm ?? 'Quba Bağı', noNav: true, mutate: cut(opts.price), email: opts.email });
  if (opts.farm !== undefined && opts.farm !== 'Quba Bağı') { /* farm picked by openFin only without noNav */ }
  if (opts.allFarms) await finFarm(p, 'Bütün bağlar');
  if (width < 960) { await p.locator('button:visible').first().click(); await p.waitForTimeout(500); }
  await p.locator('.agri-nav', { hasText: 'Materiallar' }).first().click();
  await p.waitForTimeout(900);
  return p;
}
const expandParsinka = async (p) => {
  await p.locator('.agri-row').filter({ hasText: 'Parsinka (stolba)' }).filter({ hasText: 'diqqət' }).first().click();
  await p.waitForTimeout(400);
};
const groupText = (p, label) =>
  p.evaluate((label) => {
    const heads = [...document.querySelectorAll('div')].filter((e) => e.offsetParent && e.innerText.trim().startsWith(label + '\n') && getComputedStyle(e).borderRadius === '14px');
    const g = heads.at(-1);
    return g ? g.innerText.split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 40) : null;
  }, label);
const fieldLines = (p) => p.evaluate(() => {
  const row = [...document.querySelectorAll('.agri-row')].find((e) => /Parsinka \(stolba\)/.test(e.innerText) && /yer/.test(e.innerText) && e.offsetParent);
  return row ? row.parentElement.innerText.split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 30) : null;
});
const pill = (p, name) => p.getByText(name, { exact: true }).first();
const confirmBtn = (p, action) => p.getByRole('button', { name: action === 'return' ? 'Anbara qaytar' : 'Ziyan yaz', exact: true }).last();

try {
  if (part === 'look') {
    const p = await open();
    await expandParsinka(p);
    show('L0 sizes', await p.evaluate(() => [...document.querySelectorAll('span, button')].filter((e) => e.offsetParent && /^(diqqət|anbara qaytar|ziyan yaz|silinmiş cərgəyə istinad)$/.test(e.innerText.trim())).map((e) => { const r = e.getBoundingClientRect(); return `${e.innerText.trim()} ${Math.round(r.width)}x${Math.round(r.height)} svg=${e.querySelectorAll('svg, i').length}`; })));
    const pr = pill(p, 'anbara qaytar');
    const before = await pr.evaluate((e) => getComputedStyle(e).filter + ' ' + getComputedStyle(e).backgroundColor);
    await pr.hover(); await p.waitForTimeout(200);
    show('L1 pill hover', { before, after: await pr.evaluate((e) => getComputedStyle(e).filter + ' ' + getComputedStyle(e).backgroundColor) });
    for (const action of ['return', 'loss']) {
      await pill(p, action === 'return' ? 'anbara qaytar' : 'ziyan yaz').click();
      await p.waitForTimeout(500);
      const m = await modal(p);
      show(`D0 ${action}`, { box: m?.box, overlay: m?.overlay, z: m?.z, padding: m?.card.padding });
      show(`D1 ${action} shadow, bold, label span`, await p.evaluate(() => {
        const card = [...document.querySelectorAll('.agri-modal-card')].filter((e) => e.offsetParent).at(-1);
        const sp = card.querySelector('label span');
        const err = card.querySelector('input') && card.querySelector('input').parentElement;
        return { shadow: getComputedStyle(card).boxShadow, bold: [...card.querySelectorAll('b')].map((b) => b.innerText), labelSpan: sp ? `${sp.innerText} ${getComputedStyle(sp).color} ${getComputedStyle(sp).fontWeight}` : null };
      }));
      const qty = p.locator('input[type="number"]').last();
      await qty.fill('99999999'); await p.waitForTimeout(250);
      show(`D2 ${action} over line style`, await p.evaluate(() => { const e = [...document.querySelectorAll('div')].find((d) => d.offsetParent && /^Maksimumdan çoxdur/.test(d.innerText.trim()) && d.children.length === 0); if (!e) return null; const c = getComputedStyle(e); return `${c.fontSize}/${c.fontWeight} ${c.color} mt${c.marginTop}`; }));
      await qty.fill('5');
      await p.keyboard.press('Escape'); await p.waitForTimeout(300);
      show(`D3 ${action} open after Escape`, !!(await modal(p)));
      await p.mouse.click(5, 5); await p.waitForTimeout(300);
      show(`D3 ${action} open after outside click`, !!(await modal(p)));
      await p.getByRole('button', { name: 'İmtina', exact: true }).last().click(); await p.waitForTimeout(300);
      show(`D3 ${action} open after İmtina`, !!(await modal(p)));
    }
    show('S scroll', await p.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]));
  }

  if (part === 'flow' || part === 'loss') {
    const action = part === 'flow' ? 'return' : 'loss';
    const p = await open();
    show('F0 cards', await p.evaluate(() => [...document.querySelectorAll('div')].filter((e) => e.offsetParent && /^(Sahədə işlək|Anbarda|Yararsız)\n/.test(e.innerText.trim()) && e.innerText.length < 90).map((e) => e.innerText.replace(/\s+/g, ' ')).slice(0, 3)));
    await expandParsinka(p);
    await pill(p, action === 'return' ? 'anbara qaytar' : 'ziyan yaz').click(); await p.waitForTimeout(400);
    await p.locator('input[type="number"]').last().fill('50'); await p.waitForTimeout(200);
    await confirmBtn(p, action).click(); await p.waitForTimeout(600);
    show('F1 toasts', await toasts(p));
    await pill(p, action === 'return' ? 'anbara qaytar' : 'ziyan yaz').click(); await p.waitForTimeout(400);
    show('F2 second dialog', (await modal(p))?.text.slice(0, 3));
    show('F2 second input', (await modal(p))?.inputs);
    await p.locator('input[type="number"]').last().fill(''); await p.waitForTimeout(200);
    await confirmBtn(p, action).click(); await p.waitForTimeout(600);
    show('F3 toasts', await toasts(p));
    show('F3 Parsinka after the rest', await fieldLines(p));
    show('F3 diqqət chips left', await p.evaluate(() => [...document.querySelectorAll('span')].filter((e) => e.offsetParent && e.innerText.trim() === 'diqqət').length));
    show('F4 cards', await p.evaluate(() => [...document.querySelectorAll('div')].filter((e) => e.offsetParent && /^(Sahədə işlək|Anbarda|Yararsız)\n/.test(e.innerText.trim()) && e.innerText.length < 90).map((e) => e.innerText.replace(/\s+/g, ' ')).slice(0, 3)));
    const target = action === 'return' ? 'Anbarda' : 'Yararsız';
    const rows = p.locator('.agri-row').filter({ hasText: 'Parsinka (stolba)' });
    for (let i = 0; i < (await rows.count()); i++) { const t = await rows.nth(i).innerText(); if (!/diqqət/.test(t)) { await rows.nth(i).click().catch(() => {}); await p.waitForTimeout(200); } }
    show(`F5 ${target} group`, await groupText(p, target));
    if (action === 'loss') {
      await p.locator('.agri-nav', { hasText: 'Maliyyə' }).first().click(); await p.waitForTimeout(700);
      const more = p.getByText('Daha çox ▾', { exact: true });
      if (await more.count()) { await more.first().click(); await p.waitForTimeout(300); }
      await p.getByText('Ziyan', { exact: true }).first().click(); await p.waitForTimeout(800);
      const txt = await p.evaluate(() => document.body.innerText.split('\n').map((x) => x.trim()).filter(Boolean));
      const at = txt.map((x, i) => (/Silinmiş cərgəyə istinad/.test(x) ? i : -1)).filter((i) => i >= 0);
      show('F6 Ziyan journal around the rows', at.map((i) => txt.slice(Math.max(0, i - 3), i + 3).join(' | ')));
      await p.getByText(/^Silinmiş cərgəyə istinad/).first().click().catch(() => {}); await p.waitForTimeout(500);
      show('F7 detail', (await modal(p))?.text);
    }
  }

  if (part === 'priced') {
    const p = await open({ price: '7 ₼/ədəd' });
    await expandParsinka(p);
    await pill(p, 'ziyan yaz').click(); await p.waitForTimeout(400);
    show('P0 loss text', (await modal(p))?.text.slice(0, 2));
    await p.locator('input[type="number"]').last().fill('50'); await p.waitForTimeout(200);
    await confirmBtn(p, 'loss').click(); await p.waitForTimeout(600);
    show('P1 toasts', await toasts(p));
    await p.locator('.agri-nav', { hasText: 'Maliyyə' }).first().click(); await p.waitForTimeout(700);
    const more = p.getByText('Daha çox ▾', { exact: true });
    if (await more.count()) { await more.first().click(); await p.waitForTimeout(300); }
    await p.getByText('Ziyan', { exact: true }).first().click(); await p.waitForTimeout(800);
    const txt = await p.evaluate(() => document.body.innerText.split('\n').map((x) => x.trim()).filter(Boolean));
    const at = txt.map((x, i) => (/Silinmiş cərgəyə istinad/.test(x) ? i : -1)).filter((i) => i >= 0);
    show('P2 Ziyan row', at.map((i) => txt.slice(Math.max(0, i - 3), i + 4).join(' | ')));
  }

  if (part === 'dec') {
    for (const v of ['0.5', '0.0001', '200000.003', '200000.005']) {
      const p = await open();
      await expandParsinka(p);
      await pill(p, 'anbara qaytar').click(); await p.waitForTimeout(400);
      await p.locator('input[type="number"]').last().fill(v); await p.waitForTimeout(200);
      const over = ((await modal(p))?.text ?? []).some((x) => /^Maksimumdan/.test(x));
      await confirmBtn(p, 'return').click(); await p.waitForTimeout(600);
      show(`E «${v}»`, { over, open: !!(await modal(p)), toasts: await toasts(p), field: (await fieldLines(p))?.filter((x) => /cərgə 1–50|^\d[\d .]* ədəd$/.test(x)).slice(0, 4) });
      await p.context().close();
    }
  }

  if (part === 'roles') {
    const p = await open({ email: LOGINS.operator });
    const t = await p.evaluate(() => document.body.innerText);
    show('R0 operator sees', { banner: /YALNIZ BAXIR|yalnız baxışdır/.test(t), diqqet: (t.match(/diqqət/g) ?? []).length });
    await expandParsinka(p).catch((e) => show('R0 expand err', String(e).slice(0, 80)));
    show('R0 operator pills', await p.evaluate(() => [...document.querySelectorAll('button')].filter((e) => e.offsetParent && /^(anbara qaytar|ziyan yaz)$/.test(e.innerText.trim())).length));
    if (await p.getByText('anbara qaytar', { exact: true }).count()) {
      await pill(p, 'anbara qaytar').click(); await p.waitForTimeout(400);
      await confirmBtn(p, 'return').click(); await p.waitForTimeout(600);
      show('R0 operator confirm toasts', await toasts(p));
      show('R0 operator after', (await fieldLines(p))?.filter((x) => /cərgə 1–50|^\d[\d ]* ədəd$/.test(x)).slice(0, 4));
    }
    await p.context().close();
    const q = await open({ allFarms: true });
    await expandParsinka(q).catch((e) => show('R1 expand err', String(e).slice(0, 80)));
    show('R1 Bütün bağlar pills', await q.evaluate(() => [...document.querySelectorAll('button')].filter((e) => e.offsetParent && /^(anbara qaytar|ziyan yaz)$/.test(e.innerText.trim())).length));
    if (await q.getByText('anbara qaytar', { exact: true }).count()) {
      await pill(q, 'anbara qaytar').click(); await q.waitForTimeout(400);
      show('R1 dialog', (await modal(q))?.text.slice(0, 2));
      await q.locator('input[type="number"]').last().fill('50');
      await confirmBtn(q, 'return').click(); await q.waitForTimeout(600);
      show('R1 toasts', await toasts(q));
    }
  }
} finally {
  await browser.close();
}
