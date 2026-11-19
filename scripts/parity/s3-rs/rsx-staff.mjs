// Group RS pre-gate reader check, item RS1 (İşçilər). Parts (each one page, client navigation only, sahib@ unless
// named):
// - `tabel`: Sahə işləri › Davamiyyət tabeli on Şamaxı Bağı: is the leaver «Nərmin Testova» (left 17.10) listed
//   (prototype: every userStaff row, no leaver filter, wiki/prototype/Field Work Attendance Logic.md:63, :179)?
// - `cycle` (Quba Bağı): history readers read first (journal, attendance tabel, Məsrəf, Kassa, salary dialog); then
//   Reyestr › İşçilər: create «QA Yeni» (monthly), rename it «QA Təzə», switch «Elnur Məmmədov» off (the confirm's
//   leave day), delete «Rauf Hüseynov» (soft delete; «Kamran Əliyev» when Rauf is blocked); then every picker of the
//   Məsrəf / Sərmayə / Kassa əməliyyatı / Gəlir drawers, the salary dialog, the plan drawer, «Tamamla» Sİ-011 and
//   «Davamiyyət yaz» (the new name in, the off / deleted out), then the history readers again (stored names kept).
// - `roles`: menecer@ (no «Sil» on a person), muhasib@ (creates and deletes a free person).
// Usage: node scripts/parity/s3-rs/rsx-staff.mjs [width=1280] [part=cycle] > <outside the repo>
import {
  btnInModal, chromium, clearToasts, closeAll, dlg, financeTab, lines, navTo, openEdit, pickFarm, pickers, registryTab,
  rowByName, cardByName, show, start, textOf, toastAfter, toggleRow, wait,
} from './rsx-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'cycle';
const phone = width < 768;
const browser = await chromium.launch();
const PEOPLE = /QA |Elnur|Rauf|Kamran|Elşən|Nərmin|Vasif|Tural/;

async function fieldWorkTab(p, label) {
  if (!p.url().includes('/field-work')) await navTo(p, width, '/field-work');
  const tab = p.locator('main').getByRole('button', { name: label, exact: true }).first();
  const t2 = p.locator('main').getByRole('tab', { name: label, exact: true }).first();
  await ((await t2.count()) ? t2 : tab).click(); await wait(p, 1000);
}

async function history(p, tag) {
  await fieldWorkTab(p, 'Jurnal');
  show(`${tag} journal`, await lines(p, PEOPLE));
  const row = p.locator('main tr, main li').filter({ hasText: /Elnur|Rauf|Kamran/ }).first();
  if (await row.count()) {
    await row.locator('td, button').first().click({ force: true }).catch(() => {}); await wait(p, 900);
    if (await p.getByRole('dialog').count()) { show(`${tag} journal detail`, (await textOf(dlg(p))).filter((t) => PEOPLE.test(t)).slice(0, 8)); await closeAll(p); }
  }
  await fieldWorkTab(p, 'Davamiyyət tabeli');
  show(`${tag} tabel`, await lines(p, PEOPLE));
  await financeTab(p, width, 'Məsrəf');
  show(`${tag} Məsrəf`, (await lines(p, PEOPLE)).slice(0, 10));
  const exp = p.locator('main tbody tr, main ul > li').filter({ hasText: /Rauf|Elnur/ }).first();
  if (await exp.count()) {
    await exp.click(); await wait(p, 900);
    if (await p.getByRole('dialog').count()) { show(`${tag} Məsrəf detail`, (await textOf(dlg(p))).filter((t) => PEOPLE.test(t)).slice(0, 6)); await closeAll(p); }
  }
  const salary = p.getByRole('button', { name: /Maaş hesabla/ }).first();
  if (await salary.count()) {
    await salary.click(); await wait(p, 900);
    show(`${tag} salary dialog`, (await textOf(dlg(p))).filter((t) => PEOPLE.test(t) || /^\S+ 20\d\d$/.test(t)).slice(0, 12));
    await closeAll(p);
  }
  await financeTab(p, width, 'Kassa');
  show(`${tag} Kassa`, (await lines(p, PEOPLE)).slice(0, 12));
}

async function drawers(p, tag) {
  const open = async (name) => { await p.locator('main').getByRole('button', { name, exact: true }).first().click(); await wait(p, 900); };
  await financeTab(p, width, 'Məsrəf');
  await open('Yeni məsrəf'); show(`${tag} Məsrəf drawer`, await pickers(p, PEOPLE)); await closeAll(p);
  const salary = p.getByRole('button', { name: /Maaş hesabla/ }).first();
  if (await salary.count()) { await salary.click(); await wait(p, 900); show(`${tag} salary dialog pickers`, await pickers(p, PEOPLE)); await closeAll(p); }
  await financeTab(p, width, 'Sərmayə');
  await open('Sərmayə əlavə et'); show(`${tag} Sərmayə drawer`, await pickers(p, PEOPLE)); await closeAll(p);
  await financeTab(p, width, 'Kassa');
  await open('Kassa əməliyyatı'); show(`${tag} Kassa drawer`, await pickers(p, PEOPLE)); await closeAll(p);
  await financeTab(p, width, 'Gəlir');
  await open('Yeni gəlir'); show(`${tag} Gəlir drawer`, await pickers(p, PEOPLE)); await closeAll(p);
  await fieldWorkTab(p, 'Jurnal');
  await p.getByRole('button', { name: 'Yeni iş qeydi' }).first().click(); await wait(p, 900);
  show(`${tag} plan drawer`, await pickers(p, PEOPLE)); await closeAll(p);
  const done = p.locator('main tr, main li').filter({ hasText: 'Sİ-011' }).first();
  if (await done.count()) {
    await done.getByRole('button', { name: 'Tamamla', exact: true }).click(); await wait(p, 900);
    show(`${tag} complete Sİ-011`, await pickers(p, PEOPLE));
    show(`${tag} complete attendees`, (await textOf(dlg(p))).filter((t) => PEOPLE.test(t)));
    await closeAll(p);
  }
  await fieldWorkTab(p, 'Davamiyyət tabeli');
  const write = p.getByRole('button', { name: 'Davamiyyət yaz' }).first();
  if (await write.count()) {
    await write.click(); await wait(p, 900);
    show(`${tag} attendance dialog`, (await textOf(dlg(p))).filter((t) => PEOPLE.test(t)));
    await closeAll(p);
  } else show(`${tag} attendance dialog`, '(no «Davamiyyət yaz»)');
}

async function staffRow(p, name) { return phone ? cardByName(p, name) : rowByName(p, name); }

try {
  if (part === 'tabel') {
    const p = await start(browser, '/field-work', width);
    await pickFarm(p, 'Şamaxı Bağı');
    await fieldWorkTab(p, 'Davamiyyət tabeli');
    show('T Şamaxı tabel', await lines(p, PEOPLE));
    show('T Şamaxı tabel head', (await lines(p, /./)).slice(0, 14));
    await pickFarm(p, 'Bütün bağlar');
    show('T Bütün bağlar tabel', await lines(p, PEOPLE));
  }

  if (part === 'cycle') {
    const p = await start(browser, '/registry/staff', width);
    await history(p, 'H0');
    await registryTab(p, width, 'staff');
    await p.locator('main').getByRole('button', { name: 'Yeni işçi' }).click(); await wait(p, 600);
    await dlg(p).getByLabel(/^Ad\b/).fill('QA Yeni');
    await dlg(p).getByLabel(/^Aylıq maaş \(₼\)/).fill('500');
    await dlg(p).getByLabel(/^Ödəniş günləri/).fill('1-5');
    await clearToasts(p);
    await btnInModal(p, 'Əlavə et').click();
    show('S1 create', await toastAfter(p)); await clearToasts(p);
    await openEdit(p, width, 'QA Yeni');
    await dlg(p).getByLabel(/^Ad\b/).fill('QA Təzə');
    await btnInModal(p, 'Yadda saxla').click();
    show('S2 rename', await toastAfter(p)); await clearToasts(p);
    show('S3 Elnur off', await toggleRow(p, width, 'Elnur Məmmədov'));
    for (const name of ['Rauf Hüseynov', 'Kamran Əliyev']) {
      await openEdit(p, width, name);
      await btnInModal(p, 'Sil').click(); await wait(p, 900);
      const text = await textOf(dlg(p));
      show(`S4 delete «${name}» dialog`, text.slice(0, 8));
      const del = btnInModal(p, 'Sil');
      if ((await del.count()) && (await del.isEnabled())) {
        await del.click();
        show(`S4 delete «${name}»`, { toast: await toastAfter(p), row: await (await staffRow(p, name)).count() });
        await clearToasts(p);
        break;
      }
      await closeAll(p);
    }
    show('S5 staff list', await lines(p, PEOPLE));
    await drawers(p, 'P');
    await history(p, 'H1');
    show('alive', await p.evaluate(() => window.__alive === 1));
  }

  if (part === 'salary') {
    // AN-252: a leaver is in the salary month of the leave day and gone the month after (Şamaxı: Nərmin Testova
    // left 17.10; Tural Həsənov switched off today here).
    const p = await start(browser, '/registry/staff', width);
    await pickFarm(p, 'Şamaxı Bağı');
    show('M Tural off', (await toggleRow(p, width, 'Tural Həsənov')).toast);
    await financeTab(p, width, 'Məsrəf');
    show('M card', (await lines(p, /aylıq işçi|hesablanıb/)).slice(0, 3));
    await p.getByRole('button', { name: /Maaş hesabla/ }).first().click(); await wait(p, 900);
    for (const month of ['2026-10', '2026-11', '2026-12']) {
      await dlg(p).getByLabel('Ay').fill(month); await wait(p, 900);
      show(`M ${month}`, (await textOf(dlg(p))).filter((t) => PEOPLE.test(t)));
    }
    await closeAll(p);
  }

  if (part === 'roles') {
    for (const email of ['menecer@shoomla.az', 'muhasib@shoomla.az']) {
      const p = await start(browser, '/registry/staff', width, email);
      await registryTab(p, width, 'staff');
      await openEdit(p, width, 'Kamran Əliyev');
      show(`R ${email} edit buttons`, await dlg(p).getByRole('button').allInnerTexts());
      await closeAll(p);
      const add = p.locator('main').getByRole('button', { name: 'Yeni işçi' });
      if (await add.count()) {
        await add.click(); await wait(p, 600);
        await dlg(p).getByLabel(/^Ad\b/).fill('QA Rol');
        await dlg(p).getByLabel(/^Aylıq maaş \(₼\)/).fill('400');
        await dlg(p).getByLabel(/^Ödəniş günləri/).fill('5');
        await btnInModal(p, 'Əlavə et').click();
        show(`R ${email} create`, await toastAfter(p)); await clearToasts(p);
        await openEdit(p, width, 'QA Rol');
        const del = btnInModal(p, 'Sil');
        show(`R ${email} «Sil» on QA Rol`, await del.count());
        if (await del.count()) { await del.click(); await wait(p, 800); await btnInModal(p, 'Sil').click(); show(`R ${email} delete`, await toastAfter(p)); }
        await closeAll(p);
      }
      await p.context().close();
    }
  }
} finally {
  await browser.close();
}
