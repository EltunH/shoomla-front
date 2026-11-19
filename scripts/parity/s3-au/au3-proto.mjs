// S3 group AU step 1, slice AU3 (audit AR-19, AR-01 form part): the header farm switcher and the «Yeni bağ» form in
// the prototype. Rows (height, one line, dot colours, kind), outside click / Escape, scoped users, the form's save gate,
// Escape / outside click, a save (writes stay in the throw-away context), a duplicate name, a full limit.
// Map: wiki/prototype/Shell Logic.md §2-§3 (P:176-203, P:6819-6837, P:8619-8655, P:16964-16972).
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-au/au3-proto.mjs [width]
import { chromium, openAs, LOGINS, show, wait, step, dialog, toasts, loginPage, signIn, mainLines } from './au-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();

const farmBtn = (p) => p.locator('header button').filter({ has: p.locator('i[data-lucide="warehouse"], svg.lucide-warehouse') }).first();
const openMenu = async (p) => { await farmBtn(p).click(); await wait(p, 400); };
const menu = (p) => p.evaluate(() => {
  const box = [...document.querySelectorAll('header div')].find((d) => d.style.width === '248px' && d.style.position === 'absolute');
  if (!box) return null;
  const r = box.getBoundingClientRect();
  return {
    box: `${Math.round(r.width)}x${Math.round(r.height)} at y ${Math.round(r.y)}`,
    rows: [...box.querySelectorAll('div.agri-row')].map((row) => {
      const rr = row.getBoundingClientRect();
      const dot = [...row.children].find((s) => s.tagName === 'SPAN' && !s.innerText.trim());
      const label = [...row.children].find((s) => s.tagName === 'SPAN' && s.innerText.trim());
      const lc = label ? getComputedStyle(label) : null;
      return `${row.innerText.replace(/\n/g, ' | ')} :: ${Math.round(rr.height)}h${dot ? ` dot ${getComputedStyle(dot).backgroundColor}` : ''}${lc ? ` label ${lc.fontSize}/${lc.fontWeight} ${lc.color}` : ''}`;
    }),
  };
});
const farmLabel = (p) => farmBtn(p).innerText();
/** Open or close the menu to the wanted state (it closes only by its own button, a row or a nav item, P:181-203). */
const setMenu = async (p, open) => { if (Boolean(await menu(p)) !== open) await openMenu(p); };

try {
  const p = await openAs(browser, width, LOGINS.sahib);
  await step('M menu', async () => {
    show('M button', { label: await farmLabel(p), box: await farmBtn(p).evaluate((b) => { const r = b.getBoundingClientRect(); return `${Math.round(r.width)}x${Math.round(r.height)}`; }) });
    await openMenu(p);
    show('M menu Quba', await menu(p));
    const quba = p.locator('div.agri-row', { hasText: 'Quba Bağı' }).first();
    await quba.hover(); await wait(p, 200);
    show('M hover row bg', await quba.evaluate((r) => getComputedStyle(r).backgroundColor));
    await p.keyboard.press('Escape'); await wait(p, 200);
    show('M after Escape open', Boolean(await menu(p)));
    await p.mouse.click(width - 20, 880); await wait(p, 300);
    show('M after outside click open', Boolean(await menu(p)));
    await p.locator('div.agri-row', { hasText: 'Şamaxı Bağı' }).first().click(); await wait(p, 600);
    show('M pick Şamaxı', { label: await farmLabel(p), menuOpen: Boolean(await menu(p)), head: (await mainLines(p, 1)).join('') });
    await openMenu(p);
    await p.locator('div.agri-row', { hasText: 'Şamaxı Bağı' }).first().click(); await wait(p, 400);
    show('M same farm again', { label: await farmLabel(p), menuOpen: Boolean(await menu(p)) });
    await openMenu(p);
    await p.locator('div.agri-row', { hasText: 'Bütün bağlar' }).first().click(); await wait(p, 400);
    show('M Bütün bağlar', { label: await farmLabel(p) });
  });

  await step('F new farm form', async () => {
    await openMenu(p);
    await p.locator('div.agri-row', { hasText: 'Yeni bağ yarat' }).first().click(); await wait(p, 500);
    show('F open (from Bütün bağlar)', await dialog(p));
    const name = p.locator('input[placeholder="məs. Xaçmaz Bağı"]');
    const save = p.locator('button', { hasText: /^Bağı yarat$/ });
    for (const v of ['', 'A', '  A  ', 'AB', ' A B ']) {
      await name.fill(v); await wait(p, 150);
      show(`F name «${v}»`, await save.evaluate((b) => `${getComputedStyle(b).backgroundColor}|${getComputedStyle(b).cursor}`));
    }
    await name.fill('A'); await save.click(); await wait(p, 300);
    show('F click at «A»', { open: Boolean(await dialog(p)), toasts: await toasts(p) });
    await p.keyboard.press('Escape'); await wait(p, 200); show('F after Escape open', Boolean(await dialog(p)));
    await p.mouse.click(5, 890); await wait(p, 200); show('F after outside click open', Boolean(await dialog(p)));
    await p.locator('button', { hasText: /^İmtina$/ }).click(); await wait(p, 300);
    show('F İmtina', { open: Boolean(await dialog(p)), label: await farmLabel(p) });
    await openMenu(p);
    await p.locator('div.agri-row', { hasText: 'Yeni bağ yarat' }).first().click(); await wait(p, 400);
    show('F reopened inputs (kept or empty)', (await dialog(p))?.inputs);
  });

  await step('S save', async () => {
    await p.locator('input[placeholder="məs. Xaçmaz Bağı"]').fill('  AU Xaçmaz Bağı  ');
    await p.locator('input[placeholder="məs. Xaçmaz rayonu"]').fill(' Xaçmaz rayonu ');
    await p.locator('button', { hasText: /^Bağı yarat$/ }).dblclick(); await wait(p, 800);
    show('S after double click save', { open: Boolean(await dialog(p)), toasts: await toasts(p), label: await farmLabel(p), main: await mainLines(p, 12) });
    await setMenu(p, true);
    show('S menu after save', await menu(p));
    await setMenu(p, false);
  });

  await step('L full limit', async () => {
    // 8 farms against the owner's limit 8 after the save: «Yeni bağ yarat» opens the licence modal (P:8623)
    await setMenu(p, true);
    await p.locator('div.agri-row', { hasText: 'Yeni bağ yarat' }).first().click(); await wait(p, 500);
    show('L Yeni bağ yarat at full limit', await dialog(p));
    await p.locator('button', { hasText: /^Aydındır$/ }).click().catch(() => {}); await wait(p, 300);
  });
  await p.context().close();

  await step('D duplicate name (limit 20 in this context)', async () => {
    const q = await loginPage(browser, width, (s) => { s['agriUserData.v1'].cfgFarmLimit = '20'; });
    await signIn(q, LOGINS.sahib);
    await setMenu(q, true);
    await q.locator('div.agri-row', { hasText: 'Yeni bağ yarat' }).first().click(); await wait(q, 400);
    await q.locator('input[placeholder="məs. Xaçmaz Bağı"]').fill('quba bağı');
    await q.locator('button', { hasText: /^Bağı yarat$/ }).click(); await wait(q, 800);
    show('D «quba bağı» (an existing name)', { open: Boolean(await dialog(q)), toasts: await toasts(q), label: await farmLabel(q) });
    await setMenu(q, true);
    show('D menu', await menu(q));
    await q.context().close();
  });

  for (const [who, email] of [['Operator kamran', LOGINS.operator], ['Mühasib test (Bütün bağlar scope)', LOGINS.muhasib], ['qa-baxis (QA-SEZON)', LOGINS.qaBaxis]]) {
    await step(`R ${who}`, async () => {
      const q = await openAs(browser, width, email);
      await openMenu(q);
      show(`R ${who} menu`, await menu(q));
      await q.context().close();
    });
  }

  await step('E empty limit (cfgFarmLimit 0, licence default)', async () => {
    const q = await loginPage(browser, width, (s) => { s['agriUserData.v1'].cfgFarmLimit = ''; });
    await signIn(q, LOGINS.sahib);
    await openMenu(q);
    show('E menu with the licence default', await menu(q));
    await q.context().close();
  });
} catch (e) {
  console.log('ERR', String(e).slice(0, 600));
}
await browser.close();
