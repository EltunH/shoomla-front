// M2 Sahə işləri: the entry detail modal and the cancel modal on the prototype (owner data).
// Map: wiki/prototype/Field Work Detail Logic.md.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/fw/detail.mjs proto [width] [role]
//   role: sahib (default) | operator | aqronom. The owner data has no pending entry, so the script adds one
//   (Sİ-990, a copy of an f1 entry with materials, status «gözləyir», date 05.11.2026) to the page's own localStorage.
import { chromium, protoNav } from '../a3-pl/gate/h.mjs';
import { readFileSync } from 'node:fs';

const width = Number(process.argv[3] ?? 1280);
const role = process.argv[4] ?? 'sahib';
const email = { sahib: '', operator: 'resad@agroshefa.az', aqronom: 'aqronom@agroshefa.az' }[role];
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();

async function open() {
  const ctx = await browser.newContext({ viewport: { width, height: 900 } });
  const data = JSON.parse(readFileSync(process.env.SHOOMLA_OWNER_DATA, 'utf8'));
  const seed = Object.fromEntries(Object.entries(data).filter(([k]) => k !== '_export').map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)]));
  await ctx.addInitScript((seed) => {
    if (location.port !== '8090' || sessionStorage.getItem('__seeded')) return;
    for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v);
    // The synthetic pending entry.
    const u = JSON.parse(localStorage.getItem('agriUserData.v1'));
    const src = u.fwList.find((w) => w.farm === 'f1' && (w.mats || []).length) || u.fwList.find((w) => w.farm === 'f1');
    const { water, normaAlti, dozaKen, phiKen, actualQty, ...rest } = src;
    u.fwList = [{ ...rest, id: 'zz990-0', docNo: 'Sİ-990', date: '05.11.2026', status: 'gözləyir', actual: '', groupN: 1,
      mats: (src.mats || []).map((m) => ({ srcId: m.srcId, name: m.name, unit: m.unit, taken: m.taken || 1, exId: 'zzex' })) }, ...u.fwList];
    localStorage.setItem('agriUserData.v1', JSON.stringify(u));
    sessionStorage.setItem('__seeded', '1');
  }, seed);
  const p = await ctx.newPage();
  await p.goto('http://127.0.0.1:8090/agri%20FMS.dc.html');
  if (email) await p.locator('input').first().fill(email);
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForTimeout(1500);
  return p;
}

/** The topmost modal overlay (fixed, rgba(15,23,42,.4x)): card box + style, text lines, buttons, inputs. */
const modal = (p) =>
  p.evaluate(() => {
    const ov = [...document.querySelectorAll('div')].filter((e) => {
      const c = getComputedStyle(e);
      return c.position === 'fixed' && /rgba\(15, 23, 42, 0\.4[24]\)/.test(c.backgroundColor) && e.getBoundingClientRect().width > 0;
    });
    const o = ov.at(-1);
    if (!o) return null;
    const card = o.firstElementChild;
    const r = card.getBoundingClientRect();
    const c = getComputedStyle(card);
    const vis = (e) => e.getClientRects().length > 0;
    return {
      overlay: `${getComputedStyle(o).backgroundColor} z${getComputedStyle(o).zIndex}`,
      card: `${Math.round(r.width)}x${Math.round(r.height)} pad ${c.padding} radius ${c.borderRadius} maxH ${c.maxHeight}`,
      text: o.innerText.split('\n').map((t) => t.trim()).filter(Boolean),
      buttons: [...o.querySelectorAll('button')].filter(vis).map((b) => {
        const s = getComputedStyle(b);
        return `${b.innerText.trim()} | ${s.backgroundColor} ${s.color} ${s.cursor}`;
      }),
      inputs: [...o.querySelectorAll('input, select, textarea')].filter(vis).map((i) => `${i.tagName}:${i.value}|${i.placeholder || ''}`),
    };
  });

/** The toast stack (fixed top-right, z 130, P:4014). */
const toasts = (p) =>
  p.evaluate(() => [...document.querySelectorAll('div')].filter((e) => { const c = getComputedStyle(e); return c.position === 'fixed' && c.zIndex === '130'; }).map((e) => e.innerText.trim()).filter(Boolean));

const rowOf = (p, docNo) => p.locator('tr', { hasText: docNo });
async function openByEye(p, docNo) {
  const r = rowOf(p, docNo);
  if (!(await r.count())) return false;
  await r.first().locator('button[title="Ətraflı bax"]').click();
  await p.waitForTimeout(500);
  return true;
}
async function openBySearch(p, docNo) {
  const q = p.locator('input[placeholder^="Axtarış: müştəri"]');
  if (!(await q.count()) || !(await q.isVisible())) return false;
  await q.fill(docNo);
  await p.waitForTimeout(400);
  const hit = p.locator('.agri-row', { hasText: docNo }).first();
  if (!(await hit.count())) return false;
  await hit.click();
  await p.waitForTimeout(600);
  return true;
}
async function closeModal(p) {
  const b = p.getByRole('button', { name: /^(Bağla|İmtina)$/ });
  await b.last().click().catch(() => {});
  await p.waitForTimeout(300);
}

try {
  const p = await open();
  await protoNav(p, width, 'Sahə işləri');
  show('role', role);
  show('journal rows (default range)', await p.locator('tr').count());
  // Pending row: actions present for this role?
  const pr = rowOf(p, 'Sİ-990');
  show('P0 pending row buttons', await pr.first().locator('button').evaluateAll((bs) => bs.map((b) => b.innerText.trim() || b.title)).catch(() => 'no row'));
  // Detail of each kind. Search (1280 only, all farms) or eye (active farm, default last month).
  const docs = ['Sİ-990', 'Sİ-074', 'Sİ-073', 'Sİ-071', 'Sİ-064', 'Sİ-079', 'Sİ-076', 'Sİ-087', 'Sİ-093', 'Sİ-085', 'Sİ-058', 'Sİ-083'];
  for (const d of docs) {
    const ok = (await openByEye(p, d)) || (await openBySearch(p, d));
    if (!ok) { show(`D ${d}`, 'not reachable'); continue; }
    show(`D ${d}`, await modal(p));
    // Escape and outside click keep it open?
    if (d === 'Sİ-990') {
      await p.keyboard.press('Escape'); await p.waitForTimeout(250);
      show('D esc open', Boolean(await modal(p)));
      await p.mouse.click(3, 3); await p.waitForTimeout(250);
      show('D outside open', Boolean(await modal(p)));
    }
    // Water form: open it, drive empty / 0 / negative / decimal, read the save colour.
    if (d === 'Sİ-073' || d === 'Sİ-087') {
      const wb = p.getByRole('button', { name: /^Su faktını (yaz|düzəlt)$/ });
      if (await wb.count()) {
        await wb.click(); await p.waitForTimeout(300);
        show(`W ${d} open`, await modal(p));
        const h = p.locator('input[placeholder="neçə saat"]');
        for (const v of ['', '0', '-3', '2,5']) {
          await h.fill(v); await p.waitForTimeout(250);
          const m = await modal(p);
          show(`W ${d} hours «${v}»`, m && { save: m.buttons.find((b) => b.startsWith('Yadda saxla')), calc: m.text.filter((t) => /m³/.test(t)) });
        }
        const rs = p.locator('input[placeholder="səbəb, məs. saat səhv yazılıb"]');
        if (await rs.count()) for (const v of ['ab', 'abc']) {
          await rs.fill(v); await p.waitForTimeout(250);
          show(`W ${d} reason «${v}»`, (await modal(p)).buttons.find((b) => b.startsWith('Yadda saxla')));
        }
        if (d === 'Sİ-073') {
          // Save (hours 2,5, reason abc): toast, the water line, the form closes, the detail stays.
          await p.getByRole('button', { name: /^Yadda saxla$/ }).click(); await p.waitForTimeout(400);
          show(`W ${d} saved toasts`, await toasts(p));
          const m = await modal(p);
          show(`W ${d} after save`, m && { water: m.text.filter((t) => /^Su:/.test(t)), buttons: m.buttons });
        } else {
          await p.getByRole('button', { name: /^İmtina$/ }).first().click(); await p.waitForTimeout(250);
        }
      }
    }
    // PHI ask: open, short reason, read the toast, cancel.
    if (d === 'Sİ-093') {
      const pb = p.getByRole('button', { name: /^(Partiya həll edildi|Geri al)$/ });
      show('PHI button', await pb.count());
      if (await pb.count()) {
        await pb.click(); await p.waitForTimeout(300);
        show('PHI ask', (await modal(p)).inputs);
        await p.locator('input[placeholder^="Səbəb — məs. partiya"]').fill('abcd');
        await p.getByRole('button', { name: /^Təsdiq et$/ }).click(); await p.waitForTimeout(400);
        show('PHI short toast', await toasts(p));
        await p.getByRole('button', { name: /^İmtina$/ }).first().click(); await p.waitForTimeout(250);
      }
    }
    await closeModal(p);
  }
  // Cancel modal on the pending entry.
  const x = rowOf(p, 'Sİ-990').first().locator('button[title^="Səhər planını ləğv et"]');
  show('C cancel button', await x.count());
  if (await x.count()) {
    await x.click(); await p.waitForTimeout(400);
    show('C1 open', await modal(p));
    await p.keyboard.press('Escape'); await p.waitForTimeout(250);
    show('C esc open', Boolean(await modal(p)));
    await p.mouse.click(3, 3); await p.waitForTimeout(250);
    show('C outside open', Boolean(await modal(p)));
    const inp = p.locator('input[placeholder="məs. yağış düşdü, iş təxirə salındı"]');
    for (const v of ['', '  ab ', 'abc']) {
      await inp.fill(v); await p.waitForTimeout(250);
      show(`C2 reason «${v}»`, (await modal(p)).buttons.find((b) => b.startsWith('Ləğv et')));
    }
    await inp.fill('  yağış düşdü  ');
    await p.getByRole('button', { name: /^Ləğv et$/ }).click(); await p.waitForTimeout(500);
    show('C3 modal after save', Boolean(await modal(p)));
    show('C3 toasts', await toasts(p));
    const row = rowOf(p, 'Sİ-990').first();
    show('C4 journal row', await row.evaluate((r) => ({ text: r.innerText.replace(/\s+/g, ' ').trim(), opacity: getComputedStyle(r).opacity })).catch(() => 'no row'));
    if (await openByEye(p, 'Sİ-990')) { show('C5 cancelled detail', await modal(p)); await closeModal(p); }
  }
} finally {
  await browser.close();
}
