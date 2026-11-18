// Group RC slice RC2 («İtki səbəbləri», registry tab `losses`), prototype side, owner data (Sahib, Quba Bağı unless named).
// Parts: list (rows, columns, Mənbə, switch, no detail on a row / card click), add (modal frame, save gate, duplicates by
// `_nrmNm`, valid add, the same again, double click), edit (edit modal, same value, case-only rename, rename onto
// another reason, delete dialog), switch (deactivate / restore and the tree-loss modal reason list, the reader),
// warn (a custom reason typed in the tree-loss modal joins the catalogue; its delete dialog counts the loss record),
// allfarms («Bütün bağlar»: merged rows, «+» toast, switch key), roles (Mühasib, QA-S Baxış).
// Writes happen only inside the throw-away browser context.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-rc/rc2-proto.mjs [width=1280] [part=all]
import {
  chromium, protoFarm, openAs, nav, tab, toasts, view, modal, modalTexts, header, closeModal, rowByName, inModal,
  btnInModal, show, wait, sleepToast,
} from './rc1-h.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const on = (name) => part === 'all' || part === name;
const browser = await chromium.launch();
const PLIST = '[data-screen-label="Kvartallar"]';
const PPANEL = '[data-screen-label="Kvartal detalı"]';

async function openLosses(email) {
  const p = await openAs(browser, width, email);
  await tab(p, width, 'losses');
  return p;
}
const names = async (p) => { const v = await view(p, 30); return width >= 820 ? v.rows.map((r) => `${r.cells.slice(0, 2).join('/')}|op=${r.op}|${r.cells.slice(2).join('/')}`) : v.cards.map((c) => `${c.text}|op=${c.op}`); };
async function add(p, name) {
  if (!(await modal(p))) { await header(p).click(); await wait(p, 300); }
  await inModal(p, 'input').first().fill(name); await wait(p, 150);
  await btnInModal(p, 'Əlavə et').click(); await wait(p, 400);
  return { open: Boolean(await modal(p)), toast: await toasts(p), rows: await names(p) };
}
const openEdit = async (p, n) => {
  if (width >= 820) await rowByName(p, n).locator('button[title="Redaktə et"]').click();
  else await p.locator('main div[style*="cursor: pointer"]', { hasText: n }).first().locator('button').click();
  await wait(p, 300);
};
/** The tree-loss modal reason list (Əkmələr › 1-ci kvartal › first planting › «İtki / köçür»), then back to Reyestr › losses. */
async function lossReasons(p, typeCustom = null) {
  await nav(p, width, 'Əkmələr & Mövsümlər');
  const panel = p.locator(PPANEL);
  // The kvartal panel may still be open from an earlier visit; a second row click would close it.
  if (!(await panel.locator('.agri-row').first().isVisible().catch(() => false))) { await p.locator(PLIST).locator('.agri-row', { hasText: '1-ci kvartal' }).first().click(); await wait(p, 600); }
  if (!(await panel.getByText('İtki / köçür').first().isVisible().catch(() => false))) { await panel.locator('.agri-row').first().click(); await wait(p, 400); }
  await panel.getByText('İtki / köçür').first().click(); await wait(p, 500);
  const m = p.locator('.agri-modal-card', { hasText: 'Ağac itkisi' });
  const sel = m.locator('select').first();
  const opts = await sel.evaluate((s) => [...s.options].map((o) => o.text));
  let saved = null;
  if (typeCustom) {
    await m.getByPlaceholder('məs. 12').fill('1');
    await sel.selectOption({ label: '+ Başqa səbəb…' }); await wait(p, 300);
    await m.getByPlaceholder(/Səbəbi yazın/).fill(typeCustom); await wait(p, 200);
    await m.locator('button').last().click(); await wait(p, 500);
    saved = { open: await m.count(), toast: await toasts(p) };
    await sleepToast(p);
  } else {
    await m.locator('button', { hasText: /^İmtina$/ }).last().click(); await wait(p, 300);
  }
  await nav(p, width, 'Reyestr');
  await tab(p, width, 'losses');
  return { opts, saved };
}

try {
  if (on('list')) {
    const p = await openLosses();
    const v = await view(p, 30);
    show('L view', v);
    show('L primary', await header(p).innerText());
    if (width >= 820) {
      await rowByName(p, 'Quruma').locator('td').first().click(); await wait(p, 300);
      show('L row click → modal', await modal(p));
      show('L Quruma cells', await rowByName(p, 'Quruma').evaluate((r) => [...r.querySelectorAll('td')].map((td) => `${td.innerText.trim()}|${getComputedStyle(td).cursor}|${getComputedStyle(td).color}|${getComputedStyle(td).fontWeight}`)));
    } else {
      await p.locator('main div[style*="cursor: pointer"]', { hasText: 'Quruma' }).first().click(); await wait(p, 300);
      show('L card click → modal', await modal(p));
    }
  }

  if (on('add')) {
    const p = await openLosses();
    await header(p).click(); await wait(p, 400);
    show('A open', await modal(p));
    show('A texts', await modalTexts(p));
    const name = inModal(p, 'input').first();
    for (const n of ['', 'D', 'Do', '  D  ', '12', '0', '1,5']) {
      await name.fill(n); await wait(p, 150);
      show(`A gate «${n}»`, (await modal(p))?.buttons.find((b) => /^Əlavə et/.test(b)));
    }
    await name.fill(''); await btnInModal(p, 'Əlavə et').click(); await wait(p, 300);
    show('A grey click', { open: Boolean(await modal(p)), toast: await toasts(p) });
    await p.keyboard.press('Escape'); await wait(p, 200);
    show('A after Escape open', Boolean(await modal(p)));
    await p.mouse.click(5, 5); await wait(p, 200);
    show('A after outside click open', Boolean(await modal(p)));
    for (const n of ['quruma', 'QURUMA', ' Quruma ', 'Quruma.', 'Şaxta/dolu', 'saxta dolu', 'Mexaniki-zədə']) {
      show(`A dup «${n}»`, await add(p, n));
      await sleepToast(p);
    }
    await closeModal(p);
    show('A valid «Dolu test»', await add(p, 'Dolu test'));
    await sleepToast(p);
    show('A same again «Dolu test»', await add(p, 'Dolu test'));
    await sleepToast(p);
    show('A case variant «DOLU TEST»', await add(p, 'DOLU TEST'));
    await sleepToast(p);
    await closeModal(p);
    show('A trimmed «  Su basması  »', await add(p, '  Su basması  '));
    await sleepToast(p);
    await header(p).click(); await wait(p, 300);
    await inModal(p, 'input').first().fill('Külək');
    const before = (await names(p)).length;
    await btnInModal(p, 'Əlavə et').dblclick(); await wait(p, 400);
    show('A double click', { open: Boolean(await modal(p)), toast: await toasts(p), before, after: (await names(p)).length });
  }

  if (on('edit')) {
    const p = await openLosses();
    await add(p, 'Dolu test'); await sleepToast(p);
    await add(p, 'Külək'); await sleepToast(p);
    await openEdit(p, 'Dolu test');
    show('E open', await modal(p));
    show('E texts', await modalTexts(p));
    await btnInModal(p, 'Yadda saxla').click(); await wait(p, 400);
    show('E same value save', { open: Boolean(await modal(p)), toast: await toasts(p), rows: await names(p) });
    await sleepToast(p);
    for (const n of ['DOLU TEST', 'quruma', 'külək', 'Dolu testi']) {
      if (!(await modal(p))) await openEdit(p, 'Dolu test');
      await inModal(p, 'input').first().fill(n); await wait(p, 150);
      await btnInModal(p, 'Yadda saxla').click(); await wait(p, 400);
      show(`E rename → «${n}»`, { open: Boolean(await modal(p)), toast: await toasts(p), rows: await names(p) });
      await sleepToast(p);
      if (n === 'Dolu testi') break;
    }
    await closeModal(p);
    await openEdit(p, 'Dolu testi');
    await btnInModal(p, 'Sil').click(); await wait(p, 300);
    show('E delete free', await modal(p));
    show('E delete texts', await modalTexts(p));
    await p.keyboard.press('Escape'); await wait(p, 200);
    show('E delete after Escape open', Boolean(await modal(p)));
    await btnInModal(p, 'Sil').click(); await wait(p, 400);
    show('E delete confirm', { open: Boolean(await modal(p)), toast: await toasts(p), rows: await names(p) });
  }

  if (on('switch') && width >= 820) {
    const p = await openLosses();
    show('W reasons before', (await lossReasons(p)).opts);
    const sw = () => rowByName(p, 'Quruma').locator('button[title^="Aktiv"], button[title^="Deaktiv"]');
    await sw().click(); await wait(p, 300);
    show('W Quruma off', { toast: await toasts(p), confirm: Boolean(await modal(p)), title: await sw().getAttribute('title'), rows: await names(p) });
    await sleepToast(p);
    show('W reasons with Quruma off', (await lossReasons(p)).opts);
    await add(p, 'Dolu test'); await sleepToast(p);
    const sw2 = () => rowByName(p, 'Dolu test').locator('button[title^="Aktiv"], button[title^="Deaktiv"]');
    await sw2().click(); await wait(p, 300); await sleepToast(p);
    show('W add same name while off', await add(p, 'Dolu test'));
    await sleepToast(p);
    if (await modal(p)) await closeModal(p);
    show('W add case variant while off', await add(p, 'dolu test'));
    await sleepToast(p);
    if (await modal(p)) await closeModal(p);
    show('W reasons with Dolu test off', (await lossReasons(p)).opts);
    // «Bütün bağlar» key vs the orchard key
    await sw().click(); await wait(p, 300); await sleepToast(p);
    await protoFarm(p, 'Bütün bağlar'); await tab(p, width, 'losses');
    show('W all farms rows', await names(p));
    await rowByName(p, 'Mexaniki zədə').locator('button[title^="Aktiv"], button[title^="Deaktiv"]').click(); await wait(p, 300);
    show('W all farms Mexaniki off', { toast: await toasts(p), rows: await names(p) });
    await sleepToast(p);
    await protoFarm(p, 'Quba Bağı'); await tab(p, width, 'losses');
    show('W Quba rows after all-farms off', await names(p));
    show('W Quba tree-loss reasons after all-farms off', (await lossReasons(p)).opts);
  }

  if (on('warn') && width >= 820) {
    const p = await openLosses();
    const r = await lossReasons(p, 'Su basması test');
    show('X custom reason saved', r);
    show('X losses rows', await names(p));
    show('X reasons now', (await lossReasons(p)).opts);
    await openEdit(p, 'Su basması test');
    await btnInModal(p, 'Sil').click(); await wait(p, 300);
    show('X delete warn', await modal(p));
    show('X delete warn texts', await modalTexts(p));
    await btnInModal(p, 'Sil').click(); await wait(p, 400);
    show('X delete confirm', { open: Boolean(await modal(p)), toast: await toasts(p), rows: await names(p) });
    await sleepToast(p);
    show('X reasons after delete', (await lossReasons(p)).opts);
  }

  if (on('allfarms')) {
    const p = await openLosses();
    await add(p, 'Dolu test'); await sleepToast(p);
    await protoFarm(p, 'Şamaxı Bağı'); await tab(p, width, 'losses');
    show('F Şamaxı rows', await names(p));
    await add(p, 'Şamaxı səbəbi'); await sleepToast(p);
    await protoFarm(p, 'Bütün bağlar'); await tab(p, width, 'losses');
    const v = await view(p, 30);
    show('F all farms view', { head: v.head, banners: v.banners, th: v.th, rows: await names(p) });
    await header(p).click(); await wait(p, 300);
    show('F + toast', { modal: Boolean(await modal(p)), toast: await toasts(p) });
    await sleepToast(p);
    if (width >= 820) {
      show('F pencil on «Dolu test»', await rowByName(p, 'Dolu test').locator('button[title="Redaktə et"]').count());
      await openEdit(p, 'Dolu test');
      show('F edit modal in all farms', await modal(p));
      await inModal(p, 'input').first().fill('Dolu test 2');
      await btnInModal(p, 'Yadda saxla').click(); await wait(p, 400);
      show('F rename in all farms', { toast: await toasts(p), rows: await names(p) });
      await sleepToast(p);
    }
  }

  if (on('legacy')) {
    // An old string row of `userLossReasons` (before 06.10 the list had no orchard): put one into the stored data,
    // reload (the seed runs once per tab), and read the row in Quba, Şamaxı and «Bütün bağlar».
    const p = await openLosses();
    await p.evaluate(() => { const d = JSON.parse(localStorage.getItem('agriUserData.v1')); d.userLossReasons = [...(d.userLossReasons || []), 'Köhnə səbəb']; localStorage.setItem('agriUserData.v1', JSON.stringify(d)); });
    await p.reload(); await wait(p, 1500);
    if (await p.getByRole('button', { name: 'Daxil ol' }).count()) { await p.locator('input').first().fill('sahib@agroshefa.az'); await p.getByRole('button', { name: 'Daxil ol' }).click(); await wait(p, 1500); }
    await nav(p, width, 'Reyestr'); await tab(p, width, 'losses');
    show('G Quba rows', await names(p));
    await protoFarm(p, 'Şamaxı Bağı'); await tab(p, width, 'losses');
    show('G Şamaxı rows', await names(p));
    await protoFarm(p, 'Bütün bağlar'); await tab(p, width, 'losses');
    show('G all farms rows', await names(p));
    await protoFarm(p, 'Quba Bağı'); await tab(p, width, 'losses');
    if (width >= 820) {
      await openEdit(p, 'Köhnə səbəb');
      await btnInModal(p, 'Sil').click(); await wait(p, 300);
      show('G delete legacy dialog', (await modal(p))?.text);
      await btnInModal(p, 'Sil').click(); await wait(p, 400);
      show('G after delete in Quba', { toast: await toasts(p), rows: await names(p) });
      await protoFarm(p, 'Şamaxı Bağı'); await tab(p, width, 'losses');
      show('G Şamaxı after the Quba delete', await names(p));
    }
  }

  if (on('roles')) {
    for (const email of ['test@agroshefa.az', 'qa-baxis@qa.az']) {
      const p = await openAs(browser, width, email);
      await tab(p, width, 'losses');
      const v = await view(p, 10);
      show(`R ${email}`, { th: v.th, rows: v.rows, cards: v.cards, banners: v.banners, buttons: await p.locator('main button.agri-btn').count() });
      await p.context().close();
    }
  }
} finally {
  await browser.close();
}
