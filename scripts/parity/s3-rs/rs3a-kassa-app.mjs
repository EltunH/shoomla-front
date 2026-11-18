// Group RS slice RS3a step 1 («Kassa icazəsi» modal from the «İşçilər» list), app side, MSW mock (Sahib, Quba Bağı), to
// compare with rs3-proto.mjs part kassa (A2 .. A8) and rs1-proto list (the kassa cell). Parts: cell (button style,
// title, roles), modal (frame, texts, boxes, note, Escape / outside / Bağla), toggles (grant, revoke with its confirm,
// double click, the list summary after), phone (390: the card line). Writes stay in the mock of this browser context.
// Usage: node scripts/parity/s3-rs/rs3a-kassa-app.mjs [width=1280] [part=all]   (app dev server on :5173)
import {
  chromium, start, show, wait, toasts, toastAfter, clearToasts, dlg, rowByName, registryTab,
} from '../s3-rc/rcx-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const on = (name) => part === 'all' || part === name;
const browser = await chromium.launch();
const phone = width < 768;
const HINT = 'Kassa icazəsi — kim pul verə / qəbul edə bilər';

async function openStaff(email = 'sahib@shoomla.az') {
  const p = await start(browser, '/registry/customers', width, email);
  await registryTab(p, width, 'staff');
  return p;
}
const kassaDialog = (p) => p.getByRole('dialog', { name: 'Kassa icazəsi' });
const modalInfo = (p) => kassaDialog(p).evaluate((d) => {
  const r = d.getBoundingClientRect();
  const c = getComputedStyle(d);
  const overlay = getComputedStyle(d.parentElement);
  return {
    box: `${Math.round(r.width)}x${Math.round(r.height)}`,
    card: `${c.borderRadius}|${c.padding}|${c.boxShadow}`,
    overlay: `${overlay.backgroundColor}|z ${overlay.zIndex}`,
    text: d.innerText.split('\n').map((t) => t.trim()).filter(Boolean),
    buttons: [...d.querySelectorAll('button, label')].map((b) => {
      const s = getComputedStyle(b); const x = b.getBoundingClientRect();
      return `${b.innerText.trim() || b.getAttribute('aria-label')}|${s.backgroundColor}|${s.color}|${Math.round(x.width)}x${Math.round(x.height)}|${s.fontSize}/${s.fontWeight}|${s.borderTopColor}|${s.borderRadius}`;
    }),
  };
});
async function run(name, fn) {
  if (!on(name)) return;
  try { await fn(); } catch (e) { show(`ERROR ${name}`, String(e).slice(0, 300)); }
}
const kassaCell = (p, name) => rowByName(p, name).locator('td').nth(5);

try {
  await run('cell', async () => {
    if (phone) return;
    const p = await openStaff();
    for (const name of ['Elşən Quliyev', 'Rauf Hüseynov', 'Elnur Məmmədov']) {
      show(`C ${name}`, await kassaCell(p, name).locator('button, span').first().evaluate((b) => {
        const c = getComputedStyle(b); const r = b.getBoundingClientRect();
        return `${b.tagName}|${b.innerText}|${b.title}|${c.fontSize}/${c.fontWeight}|${c.color}|${c.padding}|min-h ${c.minHeight}|${c.textDecorationLine}|offset ${c.textUnderlineOffset}|${c.cursor}|${Math.round(r.width)}x${Math.round(r.height)}`;
      }));
    }
    for (const email of ['muhasib@shoomla.az', 'menecer@shoomla.az']) {
      const q = await openStaff(email);
      show(`C ${email} Rauf`, await kassaCell(q, 'Rauf Hüseynov').evaluate((td) => [td.innerText.trim(), td.querySelectorAll('button').length]));
      await q.context().close();
    }
  });

  await run('modal', async () => {
    if (phone) return;
    const p = await openStaff();
    await kassaCell(p, 'Rauf Hüseynov').getByRole('button', { name: HINT }).click(); await wait(p, 500);
    show('M Rauf modal', await modalInfo(p));
    await p.keyboard.press('Escape'); await wait(p, 400);
    show('M after Escape open', await kassaDialog(p).count());
    await kassaCell(p, 'Rauf Hüseynov').getByRole('button', { name: HINT }).click(); await wait(p, 500);
    await p.mouse.click(5, 5); await wait(p, 400);
    show('M after outside click open', await kassaDialog(p).count());
    await kassaCell(p, 'Rauf Hüseynov').getByRole('button', { name: HINT }).click(); await wait(p, 500);
    await kassaDialog(p).getByRole('button', { name: 'Bağla' }).click(); await wait(p, 400);
    show('M after Bağla open', await kassaDialog(p).count());
  });

  await run('toggles', async () => {
    if (phone) return;
    const p = await openStaff();
    await kassaCell(p, 'Rauf Hüseynov').getByRole('button', { name: HINT }).click(); await wait(p, 500);
    await clearToasts(p);
    await kassaDialog(p).getByRole('switch', { name: 'Pul qəbul edir' }).click();
    show('T grant IN toast', await toastAfter(p));
    await wait(p, 500);
    show('T switches', await kassaDialog(p).getByRole('switch').evaluateAll((a) => a.map((s) => `${s.getAttribute('aria-label')}=${s.getAttribute('aria-checked')}`)));
    await kassaDialog(p).getByRole('switch', { name: 'Pul verir' }).click(); await wait(p, 500);
    show('T revoke OUT confirm', await dlg(p).evaluate((d) => d.innerText.split('\n').map((t) => t.trim()).filter(Boolean)));
    await clearToasts(p);
    await p.getByRole('button', { name: 'İcazəni al' }).click();
    show('T revoke OUT toast', await toastAfter(p));
    await wait(p, 600);
    await kassaDialog(p).getByRole('button', { name: 'Bağla' }).click(); await wait(p, 500);
    show('T Rauf summary after', await kassaCell(p, 'Rauf Hüseynov').innerText());
    await kassaCell(p, 'Elnur Məmmədov').getByRole('button', { name: HINT }).click(); await wait(p, 500);
    await clearToasts(p);
    await kassaDialog(p).getByRole('switch', { name: 'Pul verir' }).dblclick();
    await wait(p, 1200);
    show('T double click toasts', await toasts(p));
    show('T Elnur switches', await kassaDialog(p).getByRole('switch').evaluateAll((a) => a.map((s) => `${s.getAttribute('aria-label')}=${s.getAttribute('aria-checked')}`)));
  });

  await run('phone', async () => {
    if (!phone) return;
    const p = await openStaff();
    show('P cards', await p.locator('main ul[aria-label] > li').evaluateAll((lis) => lis.map((li) => li.innerText.trim().replace(/\n+/g, ' | '))));
    show('P sideways scroll', await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth));
    // The card's top end (P:10067-10068 `bal`): the kassa button opens the modal on a phone.
    const card = p.locator('main ul[aria-label] > li').filter({ hasText: /^Rauf Hüseynov/ }).first();
    show('P card kassa', await card.getByRole('button', { name: HINT }).evaluate((b) => { const c = getComputedStyle(b); const r = b.getBoundingClientRect(); return `${b.innerText}|${c.fontSize}/${c.fontWeight}|${c.color}|${Math.round(r.width)}x${Math.round(r.height)}`; }));
    await card.getByRole('button', { name: HINT }).click(); await wait(p, 500);
    show('P kassa modal', await kassaDialog(p).evaluate((d) => { const r = d.getBoundingClientRect(); return `${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.width)}x${Math.round(r.height)}`; }));
  });
} finally {
  await browser.close();
}
