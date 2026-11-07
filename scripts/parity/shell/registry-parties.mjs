// M6 Registry parties: Müştərilər / Təchizatçılar / Torpaq sahibləri form (create, edit, validation, duplicate, cross-type
// clash), detail modal, read-only role. Map: wiki/prototype/Registry Parties Logic.md.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/shell/registry-parties.mjs proto [width]
// Prototype only. Writes happen in the throw-away browser context only (owner data file is never written).
import { readFileSync } from 'node:fs';
import { chromium, openProto } from '../a3-pl/gate/h.mjs';

const width = Number(process.argv[3] ?? 1280);
const phone = width < 820;
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();

const toast = (p) => p.evaluate(() => [...document.querySelectorAll('div')].filter((d) => d.style.zIndex === '130').map((d) => d.innerText.trim().replace(/\n/g, ' ')).join(' | '));
const dialog = (p) => p.evaluate(() => {
  const ov = [...document.querySelectorAll('div')].filter((d) => getComputedStyle(d).position === 'fixed' && /rgba\(15, 23, 42, 0\.(5|42)\)/.test(getComputedStyle(d).backgroundColor)).at(-1);
  if (!ov) return null; const card = ov.firstElementChild; const r = card.getBoundingClientRect(); const c = getComputedStyle(card);
  return { box: `${Math.round(r.width)}x${Math.round(r.height)}`, radius: c.borderRadius, text: card.innerText.split('\n').map((t) => t.trim()).filter(Boolean),
    inputs: [...card.querySelectorAll('input, textarea, select')].map((i) => `${i.tagName.toLowerCase()}:${i.type || ''}=${i.value}|ph=${i.placeholder || ''}|max=${i.maxLength}|mode=${i.inputMode || ''}`),
    buttons: [...card.querySelectorAll('button')].filter((b) => b.offsetParent).map((b) => { const s = getComputedStyle(b); return `${b.innerText.trim() || b.title || 'x'}|${s.backgroundColor}|${s.color}|${s.cursor}`; }) };
});
async function goReg(p, sub) {
  if (phone) { await p.locator('button:visible').first().click(); await p.waitForTimeout(500); }
  // a click on the active Reyestr row collapses its sub-nav (P:8605), so click it only when the sub-items are hidden
  if (!(await p.locator('aside div', { hasText: /^Müştərilər$/ }).last().isVisible().catch(() => false)) || !(await p.locator('main').innerText()).includes('Reyestr ·')) {
    await p.locator('.agri-nav', { hasText: 'Reyestr' }).click(); await p.waitForTimeout(700);
  }
  if (sub) { await p.locator('aside div', { hasText: new RegExp(`^${sub}$`) }).last().click(); await p.waitForTimeout(600); }
  else if (phone) { await p.mouse.click(380, 600); await p.waitForTimeout(400); }
}
const saveBtn = (p) => p.locator('button', { hasText: /^(Əlavə et|Yadda saxla)$/ }).last();
const saveState = (p) => saveBtn(p).evaluate((b) => { const s = getComputedStyle(b); return `${b.innerText}|${s.backgroundColor}|${s.cursor}`; });
const nameIn = (p) => p.locator('input[placeholder^="məs."]').first();
const rowsOf = (p) => p.evaluate(() => [...document.querySelectorAll('main table tbody tr')].map((r) => r.cells[0]?.innerText.trim()));

try {
  const p = await openProto(browser, width);
  for (const [sub, btn] of [['Müştərilər', 'Yeni müştəri'], ['Təchizatçılar', 'Yeni təchizatçı'], ['Torpaq sahibləri', 'Yeni torpaq sahibi']]) {
    await goReg(p, sub);
    await p.locator('main button', { hasText: btn }).click(); await p.waitForTimeout(500);
    show(`F ${sub} open`, await dialog(p));
    if (sub === 'Müştərilər') {
      for (const v of ['', 'a', 'ab', '  a  ']) { await nameIn(p).fill(v); await p.waitForTimeout(200); show(`F name «${v}»`, await saveState(p)); }
      const tel = p.locator('input[type=tel]');
      await tel.fill('+994 (50) abc-12 x34'); await p.waitForTimeout(200);
      show('F phone typed letters', await tel.inputValue());
      await tel.fill('123456789012345678901234'); await p.waitForTimeout(200);
      show('F phone 24 digits (maxLength 20)', await tel.inputValue());
      await p.keyboard.press('Escape'); await p.mouse.click(5, 5); await p.waitForTimeout(300);
      show('F Escape / outside keep open', Boolean(await dialog(p)));
      // duplicate (case / ə / spacing different) → existing selected + toast
      await nameIn(p).fill('bakı  marketləri asc'); await tel.fill(''); await p.waitForTimeout(200);
      const before = await rowsOf(p);
      await saveBtn(p).click(); await p.waitForTimeout(500);
      show('F duplicate save', { toast: await toast(p), open: Boolean(await dialog(p)), rowsBefore: before.length, rowsAfter: (await rowsOf(p)).length });
      // cross-type clash: a supplier name as customer
      await p.locator('main button', { hasText: btn }).click(); await p.waitForTimeout(400);
      await nameIn(p).fill('AgroKimya MMC'); await p.waitForTimeout(200);
      await saveBtn(p).click(); await p.waitForTimeout(500);
      show('F cross-type clash', { toast: await toast(p), open: Boolean(await dialog(p)) });
      // a new one
      await nameIn(p).fill('Yoxlama Alıcı'); await p.locator('select').last().selectOption('Fiziki'); await p.locator('input[type=tel]').fill('+994 50 1');
      await saveBtn(p).click(); await p.waitForTimeout(600);
      show('F create', { toast: await toast(p), open: Boolean(await dialog(p)), rows: await rowsOf(p) });
      // edit it: rename to an existing name (clash) then to a fresh name
      const row = p.locator('main table tbody tr', { hasText: 'Yoxlama Alıcı' });
      if (!phone) {
        await row.locator('button[title="Redaktə et"]').click(); await p.waitForTimeout(400);
        show('E edit open', await dialog(p));
        await nameIn(p).fill('AAF meyve mmc'); await saveBtn(p).click(); await p.waitForTimeout(500);
        show('E rename to existing', { toast: await toast(p), open: Boolean(await dialog(p)) });
        await nameIn(p).fill('Yoxlama Alıcı 2'); await saveBtn(p).click(); await p.waitForTimeout(500);
        show('E rename ok', { toast: await toast(p), open: Boolean(await dialog(p)), rows: await rowsOf(p) });
        // detail modal by clicking the name cell
        await p.locator('main table tbody tr', { hasText: 'Yoxlama Alıcı 2' }).locator('td').nth(3).click(); await p.waitForTimeout(400);
        show('V detail user party (no movements)', await dialog(p));
        await p.keyboard.press('Escape'); await p.mouse.click(5, 5); await p.waitForTimeout(300);
        show('V Escape / outside keep open', Boolean(await dialog(p)));
        await p.locator('button', { hasText: /^Redaktə et$/ }).last().click(); await p.waitForTimeout(400);
        show('V → edit (no Sil from detail path)', (await dialog(p))?.buttons);
        await p.locator('button', { hasText: /^Ləğv et$/ }).last().click(); await p.waitForTimeout(300);
        await p.locator('main table tbody tr').first().locator('td').first().click(); await p.waitForTimeout(400);
        show('V detail used party', await dialog(p));
        const bal = p.locator('button[title="Kassa & Balanslara keç"]');
        if (await bal.count()) { await bal.click(); await p.waitForTimeout(600); show('V balance link →', { head: (await p.locator('main').innerText()).split('\n').slice(0, 2), open: Boolean(await dialog(p)) }); }
      } else {
        await p.locator('main div', { hasText: /^Yoxlama Alıcı$/ }).last().click(); await p.waitForTimeout(400);
        show('V phone detail', await dialog(p));
        await p.mouse.click(1, 1); await p.waitForTimeout(200); // stays open (no outside close): use its × button
        await p.locator('button:has(i[data-lucide="x"]), button:has(svg)').filter({ hasNotText: /./ }).last().click(); await p.waitForTimeout(400);
        await p.waitForTimeout(5000); // let the toasts leave
      }
    } else {
      await p.locator('button', { hasText: /^Ləğv et$/ }).last().click(); await p.waitForTimeout(300);
    }
  }
  if (phone) { await goReg(p, 'Torpaq sahibləri'); show('C landowner card', await p.evaluate(() => [...document.querySelectorAll('main div')].filter((d) => d.style.cursor === 'pointer' && d.style.flexDirection === 'column').map((d) => d.innerText.split('\n')))); }
  await p.context().close();

  // read-only role: Mühasib (owner data: reyestr = 1, baxır)
  const data = JSON.parse(readFileSync(process.env.SHOOMLA_OWNER_DATA, 'utf8'));
  const seed = Object.fromEntries(Object.entries(data).filter(([k]) => k !== '_export').map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)]));
  const ctx = await browser.newContext({ viewport: { width, height: 900 } });
  await ctx.addInitScript((seed) => { if (location.port !== '8090' || sessionStorage.getItem('__seeded')) return; for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v); sessionStorage.setItem('__seeded', '1'); }, seed);
  const q = await ctx.newPage();
  await q.goto('http://127.0.0.1:8090/agri%20FMS.dc.html');
  await q.locator('input').first().fill('test@agroshefa.az');
  await q.getByRole('button', { name: 'Daxil ol' }).click(); await q.waitForTimeout(1500);
  await goReg(q, 'Müştərilər');
  show('R Mühasib', { main: (await q.locator('main').innerText()).split('\n').slice(0, 14), th: await q.evaluate(() => [...document.querySelectorAll('main thead th')].map((t) => t.innerText)) });
  if (!phone) { await q.locator('main table tbody tr').first().locator('td').first().click(); await q.waitForTimeout(400); show('R Mühasib detail', (await dialog(q))?.buttons); }
  await ctx.close();
} catch (e) {
  console.log('ERR', e.message.slice(0, 600));
}
await browser.close();
