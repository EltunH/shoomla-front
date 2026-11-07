// Fin-B: the Ziyan journal (Maliyyə › Ziyan) on the prototype: tab, filters, rows, detail / value / add / delete dialogs, roles.
// Map: wiki/prototype/Finance Ziyan Logic.md. Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/fin-b/ziyan.mjs proto [width] [roles]
// Each run uses fresh prototype pages (re-seeded from the owner data), so the writes below never reach the owner file.
import { chromium, protoNav } from '../a3-pl/gate/h.mjs';
import { PROTO_URL } from '../proto.mjs';
import { readFileSync } from 'node:fs';

const width = Number(process.argv[3] ?? 1280);
const withRoles = process.argv[4] === 'roles';
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();

/** Like proto.mjs openProto, but logs in with a chosen e-mail (the owner data has Mühasib / Baxış users). */
async function open(email = 'sahib@agroshefa.az') {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  const data = JSON.parse(readFileSync(process.env.SHOOMLA_OWNER_DATA, 'utf8'));
  const seed = Object.fromEntries(Object.entries(data).filter(([k]) => k !== '_export').map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)]));
  await context.addInitScript((seed) => {
    if (location.port !== '8090' || sessionStorage.getItem('__seeded')) return;
    for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v);
    sessionStorage.setItem('__seeded', '1');
  }, seed);
  const p = await context.newPage();
  p.on('dialog', (d) => d.dismiss());
  await p.goto(PROTO_URL);
  if (email !== 'sahib@agroshefa.az') {
    const em = p.locator('input').first();
    await em.fill(email);
  }
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForTimeout(1500);
  return p;
}

async function toZiyan(p) {
  await protoNav(p, width, 'Maliyyə');
  await p.locator('div', { hasText: /^Daha çox ▾$/ }).last().click();
  await p.waitForTimeout(300);
  await p.locator('div', { hasText: /^Ziyan$/ }).last().click();
  await p.waitForTimeout(700);
}

/** The top-most fixed overlay (rgba(15,23,42,.44)) and its card. */
const dialog = (p) =>
  p.evaluate(() => {
    const vis = (e) => e && e.offsetParent !== null;
    const ov = [...document.querySelectorAll('div')].filter((e) => getComputedStyle(e).position === 'fixed' && /rgba\(15, 23, 42, 0\.4/.test(getComputedStyle(e).backgroundColor) && e.innerText.trim()).at(-1);
    if (!ov) return null;
    const card = ov.querySelector('.agri-modal-card') ?? ov.firstElementChild;
    const r = card.getBoundingClientRect();
    const c = getComputedStyle(card);
    return {
      box: `${Math.round(r.width)}x${Math.round(r.height)}`,
      pad: c.padding, z: getComputedStyle(ov).zIndex,
      text: ov.innerText.split('\n').map((t) => t.trim()).filter(Boolean),
      inputs: [...ov.querySelectorAll('input, textarea, select')].filter(vis).map((i) => `${i.tagName === 'SELECT' ? 'select' : i.type}=${i.value}|${i.placeholder ?? ''}`),
      buttons: [...ov.querySelectorAll('button')].filter(vis).map((b) => {
        const s = getComputedStyle(b);
        return `${b.innerText.trim() || b.title} ${s.backgroundColor} ${s.color} ${s.cursor}`;
      }),
    };
  });
const view = (p) =>
  p.evaluate(() => {
    const main = document.querySelector('main') ?? document.body;
    const v = [...main.querySelectorAll('.agri-view')].find((e) => e.offsetParent && /ZİYAN DƏYƏRİ/.test(e.innerText));
    if (!v) return null;
    const kids = [...v.children].filter((e) => e.offsetParent);
    return kids.map((e) => e.innerText.split('\n').map((t) => t.trim()).filter(Boolean).slice(0, 40));
  });
const toasts = (p) =>
  p.evaluate(() => [...document.querySelectorAll('[role="status"], [role="alert"]')].map((e) => e.innerText.trim().replace(/\n/g, ' ')));
const pick = async (p, ph, text) => {
  const i = p.locator(`input[placeholder="${ph}"]`).last();
  await i.click();
  await p.waitForTimeout(600);
  const items = await p.evaluate(() => (document.activeElement?.closest('[data-selbox]')?.innerText ?? '').split('\n').map((t) => t.trim()).filter(Boolean));
  if (text) await p.locator('[data-selbox] div', { hasText: text }).last().click();
  await p.waitForTimeout(300);
  return items;
};

try {
  const p = await open();
  await toZiyan(p);
  show('Z0 header', await p.evaluate(() => {
    const t = [...document.querySelectorAll('*')].filter((e) => e.offsetParent && e.children.length === 0 && e.innerText?.trim() === 'Maliyyə').sort((a, b) => parseFloat(getComputedStyle(b).fontSize) - parseFloat(getComputedStyle(a).fontSize))[0];
    const box = t?.parentElement;
    const hb = [...document.querySelectorAll('button')].filter((b) => b.offsetParent && /^(Yeni|İxrac)$/.test(b.innerText.trim())).map((b) => b.innerText.trim());
    return { title: t?.innerText, fs: t && getComputedStyle(t).fontSize, box: box ? JSON.stringify(box.innerText) : null, hb };
  }));
  show('Z1 view all-farm f1', await view(p));
  show('Z1 styles', await p.evaluate(() => {
    const v = [...document.querySelectorAll('.agri-view')].find((e) => e.offsetParent && /ZİYAN DƏYƏRİ/.test(e.innerText));
    const g = v.children[0]; const card = g.children[0]; const r = card.getBoundingClientRect();
    const gs = getComputedStyle(g);
    const row = v.querySelector('.agri-row[title^="Ətraflı"]');
    const chip = [...(row?.querySelectorAll('span') ?? [])].find((e) => e.innerText.trim() === 'Digər');
    const vb = [...v.querySelectorAll('button')].find((b) => b.innerText.trim() === '₼ dəyər');
    const xb = [...v.querySelectorAll('button')].find((b) => b.title.startsWith('Qeydi sil'));
    const chips = [...v.children[2].querySelectorAll('button')].map((b) => `${b.innerText.trim()} ${getComputedStyle(b).backgroundColor}`);
    const info = (e) => e && (({ x, y, width: w, height: h }) => ({ x: Math.round(x), w: Math.round(w), h: Math.round(h), bg: getComputedStyle(e).backgroundColor, c: getComputedStyle(e).color, fs: getComputedStyle(e).fontSize, fw: getComputedStyle(e).fontWeight, b: getComputedStyle(e).border, rad: getComputedStyle(e).borderRadius }))(e.getBoundingClientRect());
    return { gridCols: gs.gridTemplateColumns, card: `${Math.round(r.width)}x${Math.round(r.height)}`, chips, rowChip: info(chip), valBtn: info(vb), delBtn: info(xb), row: info(row) };
  }));
  // Filters.
  const q = p.locator('input[placeholder="axtar: obyekt, səbəb, kim…"]');
  await q.fill('Parsinka'); await p.waitForTimeout(400);
  show('F1 search Parsinka', (await view(p))?.slice(0, 1).concat((await view(p))?.slice(3)));
  await q.fill('ELÇİN'); await p.waitForTimeout(400);
  show('F2 search ELÇİN (upper)', (await view(p))?.slice(3, 5));
  await q.fill(''); await p.waitForTimeout(300);
  const d = p.locator('input[title="Başlanğıc tarix"]'), d2 = p.locator('input[title="Son tarix"]');
  await d.fill('2026-09-01'); await d2.fill('2026-08-01'); await p.waitForTimeout(400);
  show('F3 reversed 01.09 → 01.08', (await view(p))?.map((x) => x.slice(0, 4)));
  await d.fill('2026-08-04'); await d2.fill('2026-08-04'); await p.waitForTimeout(400);
  show('F4 one day 04.08', (await view(p))?.map((x) => x.slice(0, 6)));
  await p.getByRole('button', { name: /^Təmizlə$/ }).click(); await p.waitForTimeout(300);
  await p.getByRole('button', { name: /^Material · / }).click(); await p.waitForTimeout(300);
  show('F5 chip Material', (await view(p))?.map((x) => x.slice(0, 4)));
  await p.getByRole('button', { name: /^Material · / }).click(); await p.waitForTimeout(300);
  show('F6 chip Material again (toggle off)', (await view(p))?.[2]);
  // Detail modal.
  await p.locator('.agri-row[title^="Ətraflı"]').first().click(); await p.waitForTimeout(400);
  show('D1 detail first row', await dialog(p));
  await p.keyboard.press('Escape'); await p.waitForTimeout(250);
  show('D2 after Escape open', Boolean(await dialog(p)));
  await p.mouse.click(5, 5); await p.waitForTimeout(250);
  show('D3 after outside click open', Boolean(await dialog(p)));
  await p.getByRole('button', { name: /^Bağla$/ }).last().click(); await p.waitForTimeout(250);
  const tree = p.locator('.agri-row[title^="Ətraflı"]', { hasText: 'Ağac itkisi' }).first();
  if (await tree.count()) { await tree.click(); await p.waitForTimeout(400); show('D4 detail tree row', await dialog(p)); await p.getByRole('button', { name: /^Bağla$/ }).last().click(); await p.waitForTimeout(250); }
  // Value modal on the first row with «₼ dəyər».
  const vbtn = p.getByRole('button', { name: '₼ dəyər' }).first();
  show('V0 value buttons', await p.getByRole('button', { name: '₼ dəyər' }).count());
  if (await vbtn.count()) {
    const rowTxt = await vbtn.locator('xpath=..').innerText();
    await vbtn.click(); await p.waitForTimeout(300);
    show('V1 value modal', await dialog(p));
    await p.mouse.click(5, 5); await p.waitForTimeout(250);
    show('V2 outside click open', Boolean(await dialog(p)));
    await p.locator('input[placeholder="məs. 45.50"]').fill('45,50');
    await p.getByRole('button', { name: /^Saxla$/ }).click(); await p.waitForTimeout(500);
    show('V3 saved 45,50 toasts', await toasts(p));
    show('V3 row', rowTxt.split('\n')[0] + ' → ' + (await p.locator('.agri-row[title^="Ətraflı"]', { hasText: rowTxt.split('\n')[2] ?? '' }).first().innerText()).replace(/\n/g, ' | '));
  }
  // Add dialog.
  await p.getByRole('button', { name: /^Yeni$/ }).first().click(); await p.waitForTimeout(500);
  show('A1 add open (Məhsul)', await dialog(p));
  const save = () => p.evaluate(() => { const b = [...document.querySelectorAll('button')].filter((x) => x.offsetParent && x.innerText.trim() === 'Qeyd et').at(-1); const c = getComputedStyle(b); return `${c.backgroundColor} ${c.cursor}`; });
  const desc = p.locator('input[placeholder^="məs. Parsinka"]');
  for (const v of ['', 'ab', '  ab  ', 'abc']) { await desc.fill(v); await p.waitForTimeout(200); show(`A2 desc «${v}» save`, await save()); }
  const date = p.locator('input[type="date"]').last();
  await date.fill(''); await p.waitForTimeout(200); show('A3 date empty save', await save());
  await date.fill('2099-01-01'); await p.waitForTimeout(200); show('A3 date 2099 save', await save());
  await date.fill(new Date().toISOString().slice(0, 10));
  await p.keyboard.press('Escape'); await p.waitForTimeout(200); show('A4 after Escape open', Boolean(await dialog(p)));
  await p.mouse.click(5, 5); await p.waitForTimeout(200); show('A4 after outside click open', Boolean(await dialog(p)));
  const cat = p.locator('select').filter({ has: p.locator('option[value="Material"]') }).last();
  for (const c of ['Material', 'Texnika', 'İnfrastruktur', 'Digər']) {
    await cat.selectOption(c); await p.waitForTimeout(300);
    const dl = await dialog(p);
    show(`A5 cat ${c}`, { text: dl.text.slice(2, 14), inputs: dl.inputs, save: await save() });
    if (c === 'Material') {
      show('A6 material items (anbardan)', await pick(p, 'material axtar…'));
      await p.keyboard.press('Escape');
      const items = await pick(p, 'material axtar…', 'Parsinka');
      const qty = p.locator('input[placeholder="məs. 300"]');
      for (const v of ['', '0', '-3', '2,5', '999999']) { await qty.fill(v); await p.waitForTimeout(250); const dl2 = await dialog(p); show(`A7 mat qty «${v}»`, { tail: dl2.text.filter((t) => /FIFO|Qalıqdan|qiymətsiz|Dəyər partiya/.test(t)), desc: dl2.inputs.find((i) => i.includes('Parsinka (stolba)|məs. Parsinka')) ?? dl2.inputs[3], save: await save() }); }
      show('A7b items before pick', items.length);
      const kv = await pick(p, 'kvartal axtar… (boş = bütün bağ)', '1-ci kvartal');
      show('A8 kvartal items', kv.slice(0, 8));
      const dl3 = await dialog(p);
      show('A8 after kvartal pick (matName kept?)', { text: dl3.text.slice(2, 22), inputs: dl3.inputs, save: await save() });
    }
    if (c === 'Texnika') {
      const sel = p.locator('select').filter({ has: p.locator('option', { hasText: '— maşın seçin' }) }).last();
      show('A9 tex options', await sel.evaluate((s) => [...s.options].map((o) => o.text)));
      await sel.selectOption({ index: 1 }); await p.waitForTimeout(300);
      const dl4 = await dialog(p);
      show('A9 tex picked', { hint: dl4.text.filter((t) => /alış qiyməti/.test(t)), inputs: dl4.inputs, save: await save() });
    }
  }
  // Save a Məhsul record with edge numbers, then delete it.
  await cat.selectOption('Məhsul'); await p.waitForTimeout(200);
  await p.locator('input[placeholder="kvartal axtar… (boş = bütün bağ)"]').last().click().catch(() => {});
  await p.keyboard.press('Escape');
  await desc.fill('QA-FinB zay alma');
  await p.locator('input[placeholder="məs. 300"]').fill('2,5');
  await p.locator('input[placeholder="kq / ədəd"]').fill(' kq ');
  await p.locator('input[placeholder="opsional"]').fill('-5');
  await p.locator('input[placeholder="məs. Sel / dolu / oğurluq / yanğın"]').fill('');
  show('A10 before save', (await dialog(p)).inputs);
  await p.getByRole('button', { name: /^Qeyd et$/ }).last().click(); await p.waitForTimeout(600);
  show('A10 after save open / toasts', [Boolean(await dialog(p)), await toasts(p)]);
  const mine = p.locator('.agri-row[title^="Ətraflı"]', { hasText: 'QA-FinB zay alma' }).first();
  show('A11 new row', (await mine.innerText()).replace(/\n/g, ' | '));
  await mine.getByTitle(/Qeydi sil/).click(); await p.waitForTimeout(300);
  show('X1 delete modal', await dialog(p));
  await p.keyboard.press('Escape'); await p.waitForTimeout(200); show('X2 after Escape open', Boolean(await dialog(p)));
  await p.getByRole('button', { name: /^Sil$/ }).click(); await p.waitForTimeout(500);
  show('X3 after Sil open / toasts / rows left', [Boolean(await dialog(p)), await toasts(p), await p.locator('.agri-row', { hasText: 'QA-FinB zay alma' }).count()]);
  // Delete modal of a stock-moving material row (warning), cancelled.
  const mm = p.locator('.agri-row[title^="Ətraflı"]', { hasText: 'yararsıza köçürülüb' }).first();
  if (await mm.count()) { await mm.getByTitle(/Qeydi sil/).click(); await p.waitForTimeout(300); show('X4 delete modal matMoved', await dialog(p)); await p.getByRole('button', { name: /^İmtina$/ }).last().click(); }
  // CSV.
  await p.getByRole('button', { name: /CSV/ }).click(); await p.waitForTimeout(500);
  show('C1 CSV drawer', await p.evaluate(() => {
    const sel = [...document.querySelectorAll('select')].find((e) => e.offsetParent && [...e.options].some((o) => o.value === 'ziyan'));
    if (!sel) return null;
    let d = sel;
    for (let i = 0; i < 8 && d.parentElement; i++) d = d.parentElement;
    return { value: sel.value, label: sel.options[sel.selectedIndex].text, text: d.innerText.split('\n').map((t) => t.trim()).filter((t) => /sətir|İxrac|Ziyan/.test(t)).slice(0, 8) };
  }));
  // Bütün bağlar.
  const p2 = await open();
  await p2.locator('button').filter({ hasText: /Quba Bağı/ }).first().click(); await p2.waitForTimeout(300);
  await p2.getByText('Bütün bağlar', { exact: true }).last().click(); await p2.waitForTimeout(600);
  await toZiyan(p2);
  show('B1 Bütün bağlar view', (await view(p2))?.map((x) => x.slice(0, 12)));
  await p2.getByRole('button', { name: /^Yeni$/ }).first().click(); await p2.waitForTimeout(400);
  show('B2 add in Bütün bağlar', (await dialog(p2))?.inputs);
  if (withRoles) {
    for (const em of ['test@agroshefa.az', 'qa-baxis@qa.az']) {
      const r = await open(em);
      await toZiyan(r).catch((e) => show(`R ${em} nav error`, String(e).slice(0, 120)));
      show(`R1 ${em} header / banner`, await r.evaluate(() => ({ hb: [...document.querySelectorAll('button')].filter((b) => b.offsetParent && /^(Yeni|İxrac)$/.test(b.innerText.trim())).map((b) => b.innerText.trim()), banner: [...document.querySelectorAll('span')].some((s) => s.offsetParent && /yalnız baxışdır/.test(s.innerText)), del: [...document.querySelectorAll('button')].filter((b) => b.offsetParent && b.title.startsWith('Qeydi sil')).length, val: [...document.querySelectorAll('button')].filter((b) => b.offsetParent && b.innerText.trim() === '₼ dəyər').length })));
      const vb = r.getByRole('button', { name: '₼ dəyər' }).first();
      if (await vb.count()) {
        await vb.click(); await r.waitForTimeout(300);
        await r.locator('input[placeholder="məs. 45.50"]').fill('7');
        await r.getByRole('button', { name: /^Saxla$/ }).click(); await r.waitForTimeout(500);
        show(`R2 ${em} value save: open / toasts / buttons left`, [Boolean(await dialog(r)), await toasts(r), await r.getByRole('button', { name: '₼ dəyər' }).count()]);
      }
    }
  }
} finally {
  await browser.close();
}
