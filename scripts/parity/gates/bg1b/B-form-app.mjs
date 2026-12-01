// Gate BG1b round 1, checker B: «Günəmuzd kateqoriyaları» form (RS2b) on the app: create fields and edge set, schedule,
// weekdays, duplicates, «Növ», edit prefill / rename clash / unchanged save / back to «Ümumi», delete flows.
// Usage: node scripts/parity/gates/bg1b/B-form-app.mjs [width] [email] [part: add|dup|edit|del|all]
import { openApp } from '../../proto.mjs';
import { launchLocked } from './lock.mjs';

const width = Number(process.argv[2] ?? 1280);
const email = process.argv[3] ?? 'sahib@shoomla.az';
const part = process.argv[4] ?? 'all';
const phone = width < 820;
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await launchLocked();
try {
  const page = await openApp(browser, '/registry/workers', width, 900, email);
  const seen = { writes: [], bad: [], errors: [] };
  page.on('request', (r) => { const u = new URL(r.url()); if (!u.pathname.startsWith('/v1/') || r.method() === 'GET') return; seen.writes.push(`${r.method()} ${u.pathname}${u.search} ${r.postData() ?? ''}`); });
  page.on('response', (r) => r.url().includes('/v1/') && r.status() >= 400 && !/refresh/.test(r.url()) && seen.bad.push(`${r.status()} ${r.request().method()} ${new URL(r.url()).pathname}`));
  page.on('console', (m) => m.type() === 'error' && !/40[0-9]|422/.test(m.text()) && seen.errors.push(m.text().slice(0, 160)));
  const wait = (ms = 500) => page.waitForTimeout(ms);
  const step = async (tag, fn) => { try { await fn(); } catch (e) { show(`${tag} FAILED`, String(e).split('\n')[0]); await page.keyboard.press('Escape').catch(() => {}); await wait(400); } };
  const toasts = () => page.evaluate(() => [...document.querySelectorAll('[data-toast]')].map((x) => x.innerText.replace(/\n/g, ' ').trim()));
  const dlg = () => page.getByRole('dialog').last();
  const info = () => page.evaluate(() => {
    const d = [...document.querySelectorAll('[role=dialog], [role=alertdialog]')].filter((e) => e.getClientRects().length).at(-1);
    if (!d) return null;
    const r = d.getBoundingClientRect(); const cs = getComputedStyle(d);
    const save = [...d.querySelectorAll('button')].find((b) => /^(Əlavə et|Yadda saxla)$/.test(b.innerText.trim()));
    return {
      box: [r.x, r.y, r.width, r.height].map(Math.round).join(','), pad: cs.padding, radius: cs.borderRadius,
      title: d.querySelector('h2')?.innerText,
      text: d.innerText.split('\n').map((t) => t.trim()).filter(Boolean),
      fields: [...d.querySelectorAll('input, select')].filter((i) => i.getClientRects().length).map((i) => { const rr = i.getBoundingClientRect(); const lab = i.id ? d.querySelector(`label[for="${i.id}"]`)?.innerText.replace(/\n/g, ' ') : ''; return `${lab}|${i.tagName === 'SELECT' ? `select=${i.value}[${[...i.options].map((o) => o.text).join('/')}]` : `${i.type}=${i.value}|ph=${i.placeholder}|max=${i.maxLength}|im=${i.inputMode}`}|${Math.round(rr.width)}x${Math.round(rr.height)}`; }),
      alerts: [...d.querySelectorAll('[role=alert], [id$=-error]')].map((x) => x.innerText).filter(Boolean),
      save: save ? `${save.innerText.trim()}|dis=${save.disabled}|${getComputedStyle(save).backgroundColor}|${getComputedStyle(save).cursor}` : null,
      buttons: [...d.querySelectorAll('button')].filter((b) => b.getClientRects().length).map((b) => b.innerText.trim() || b.getAttribute('aria-label')),
    };
  });
  const label = (re) => dlg().getByLabel(re);
  const saveState = async () => { const i = await info(); return { save: i?.save, alerts: i?.alerts }; };
  const openAdd = async () => { await page.getByRole('button', { name: 'Yeni kateqoriya' }).first().click(); await wait(); };
  const fillBase = async (name, rate = '25', rf = '') => { await label(/^Kateqoriya adı/).fill(name); await label(/^Günəmuzd qiyməti — kişi/).fill(rate); await label(/^Günəmuzd qiyməti — qadın/).fill(rf); await wait(250); };
  const rowsText = () => page.evaluate((isPhone) => isPhone ? [...document.querySelectorAll('[aria-label="Siyahının qeydləri"] li')].map((li) => li.innerText.replace(/\n/g, ' | ')) : [...document.querySelectorAll('table tbody tr')].map((tr) => tr.innerText.replace(/\t/g, ' | ').replace(/\n/g, ' ')), phone);
  const openEdit = async (name) => {
    if (phone) { await page.locator('[aria-label="Siyahının qeydləri"] li').filter({ hasText: name }).first().getByRole('button', { name: /Redaktə/ }).click(); }
    else await page.locator('table tbody tr').filter({ hasText: name }).first().getByRole('button', { name: /^Redaktə et/ }).click();
    await wait();
  };
  await wait(1200);
  console.log(`== ${email} @${width} part ${part}`);
  if (part === 'add' || part === 'all') {
    await step('open add', async () => {
      await openAdd();
      show('add', await info());
      show('focus after open', await page.evaluate(() => `${document.activeElement?.tagName}|${document.activeElement?.getAttribute('aria-label') || document.activeElement?.innerText?.slice(0, 30) || document.activeElement?.id}`));
      show('farm note style', await page.getByText(/bağına yazılacaq/).first().evaluate((e) => { const c = getComputedStyle(e); return `${e.innerText}|${c.fontSize}/${c.fontWeight}|${c.color}`; }));
      show('label styles', await dlg().locator('label').evaluateAll((ls) => ls.slice(0, 5).map((l) => { const c = getComputedStyle(l); return `${l.innerText.replace(/\n/g, ' ')}|${c.fontSize}/${c.fontWeight}|${c.color}`; })));
      for (const n of ['', 'K', ' K ', 'Ka']) { await fillBase(n, '25'); show(`name «${n}»`, await saveState()); }
      for (const r of ['', '0', 'abc', '-5', '1,5', '12.5', '12.', ',5', '0,0', '99999999']) { await label(/^Günəmuzd qiyməti — kişi/).fill(r); await wait(200); show(`rate «${r}» → «${await label(/^Günəmuzd qiyməti — kişi/).inputValue()}»`, await saveState()); }
      await label(/^Günəmuzd qiyməti — kişi/).fill('25');
      for (const r of ['abc', '0', '-3', '18,5']) { await label(/^Günəmuzd qiyməti — qadın/).fill(r); await wait(200); show(`rateF «${r}» → «${await label(/^Günəmuzd qiyməti — qadın/).inputValue()}»`, await saveState()); }
      await label(/^Günəmuzd qiyməti — qadın/).fill('');
      await label(/^Ödəniş qrafiki/).selectOption({ label: 'Hər N gündən bir' }); await wait(300);
      show('every N', await info());
      for (const n of ['', '0', 'abc', '61', '1,5', '60', '7']) { await label(/^Neçə gündən bir/).fill(n); await wait(200); show(`N «${n}» → «${await label(/^Neçə gündən bir/).inputValue()}»`, await saveState()); }
      await label(/^İlk ödəniş günü/).fill(''); await wait(200); show('start emptied', await saveState());
      await label(/^İlk ödəniş günü/).fill('2026-12-01'); await wait(200);
      await label(/^Ödəniş qrafiki/).selectOption({ label: 'Həftə günləri' }); await wait(300);
      show('weekdays', await info());
      show('chip off style', await dlg().getByRole('button', { name: 'Bazar ertəsi' }).evaluate((b) => { const c = getComputedStyle(b); const r = b.getBoundingClientRect(); return `${c.backgroundColor}|${c.color}|${c.borderTopColor}|${c.borderRadius}|${c.padding}|${c.fontSize}/${c.fontWeight}|${Math.round(r.width)}x${Math.round(r.height)}`; }));
      await dlg().getByRole('button', { name: 'Bazar ertəsi' }).click();
      await dlg().getByRole('button', { name: 'Bazar', exact: true }).click();
      await dlg().getByRole('button', { name: 'Cümə', exact: true }).click(); await wait(200);
      show('chip on style', await dlg().getByRole('button', { name: 'Bazar ertəsi' }).evaluate((b) => { const c = getComputedStyle(b); return `${c.backgroundColor}|${c.color}|${c.borderTopColor}|pressed=${b.getAttribute('aria-pressed')}`; }));
      show('weekdays 3 picked', await saveState());
      await page.keyboard.press('Escape'); await wait(400);
      show('after Escape', (await info())?.title ?? null);
      if (await info()) { await page.mouse.click(5, 880); await wait(400); show('after outside click', (await info())?.title ?? null); }
      if (!(await info())) { await openAdd(); }
      await fillBase('Gate B Həftə', '22', '18');
      await label(/^Ödəniş qrafiki/).selectOption({ label: 'Həftə günləri' });
      await dlg().getByRole('button', { name: 'Bazar ertəsi' }).click();
      await dlg().getByRole('button', { name: 'Bazar', exact: true }).click();
      await dlg().getByRole('button', { name: 'Cümə', exact: true }).click(); await wait(200);
      seen.writes.splice(0);
      await dlg().getByRole('button', { name: 'Əlavə et' }).dblclick(); await wait(1500);
      show('create dblclick', { writes: seen.writes.splice(0), toasts: await toasts(), dialog: (await info())?.title ?? null, row: (await rowsText()).find((r) => r.includes('Gate B Həftə')), order: (await rowsText()).map((r) => r.split(' | ')[0]) });
    });
    await step('Növ', async () => {
      await openAdd();
      await label(/^Növ/).selectOption({ label: 'Aylıq maaşlı' }); await wait(400);
      show('Növ Aylıq maaşlı', await info());
      await label(/^Növ/).selectOption({ label: 'Sürücü' }); await wait(400);
      show('Növ Sürücü', await info());
      await label(/^Növ/).selectOption({ label: 'Günəmuzd' }); await wait(400);
      show('Növ back Günəmuzd', (await info())?.title);
      await dlg().getByRole('button', { name: 'Ləğv et' }).click(); await wait(300);
    });
  }
  if (part === 'dup' || part === 'all') {
    for (const n of ['Göylərdən', 'göylərdən', 'GOYLERDEN', 'Goylerden', 'Göylərdən.', 'Elnur Məmmədov', 'elnur məmmədov', 'Yığım fəhləsi']) {
      await step(`dup ${n}`, async () => {
        await openAdd(); await fillBase(n, '20');
        show(`similar note «${n}»`, (await info())?.text.filter((t) => /Oxşar|oxşar/.test(t)));
        seen.writes.splice(0);
        const s = dlg().getByRole('button', { name: 'Əlavə et' });
        if (await s.isEnabled()) { await s.click(); await wait(1000); }
        show(`dup «${n}»`, { writes: seen.writes.splice(0), dialog: (await info())?.title ?? null, alerts: (await info())?.alerts, toasts: await toasts() });
        if (await info()) { await dlg().getByRole('button', { name: 'Ləğv et' }).click(); await wait(300); }
      });
    }
  }
  if (part === 'edit' || part === 'all') {
    await step('edit Göylərdən', async () => {
      await openEdit('Göylərdən');
      show('edit', await info());
      seen.writes.splice(0);
      await dlg().getByRole('button', { name: 'Yadda saxla' }).click(); await wait(1000);
      show('unchanged save', { writes: seen.writes.splice(0), toasts: await toasts(), dialog: (await info())?.title ?? null });
    });
    for (const n of ['Qonaqkənddən', 'qonaqkənddən', 'Elnur Məmmədov', 'Yığım fəhləsi']) {
      await step(`rename ${n}`, async () => {
        await openEdit('Göylərdən');
        await label(/^Kateqoriya adı/).fill(n); await wait(300);
        seen.writes.splice(0);
        const s = dlg().getByRole('button', { name: 'Yadda saxla' });
        if (await s.isEnabled()) { await s.click(); await wait(1000); }
        show(`rename «${n}»`, { writes: seen.writes.splice(0), dialog: (await info())?.title ?? null, alerts: (await info())?.alerts, toasts: await toasts() });
        if (await info()) { await dlg().getByRole('button', { name: 'Ləğv et' }).click(); await wait(300); }
      });
    }
    await step('edit to general', async () => {
      await openEdit('Qonaqkənddən');
      show('Qonaqkənddən prefill', (await info())?.fields);
      await label(/^Ödəniş qrafiki/).selectOption({ label: 'Ümumi qrafik (Tənzimləmələr)' }); await wait(200);
      seen.writes.splice(0);
      await dlg().getByRole('button', { name: 'Yadda saxla' }).click(); await wait(1000);
      show('to general', { writes: seen.writes.splice(0), toasts: await toasts(), row: (await rowsText()).find((r) => r.includes('Qonaqkənddən')) });
    });
    await step('edit Escape', async () => {
      await openEdit('Alətli işçi');
      await page.keyboard.press('Escape'); await wait(400);
      show('edit after Escape', (await info())?.title ?? null);
      if (await info()) { await page.mouse.click(5, 880); await wait(400); show('edit after outside', (await info())?.title ?? null); }
      if (await info()) { await dlg().getByRole('button', { name: 'Ləğv et' }).click(); await wait(300); }
    });
  }
  if (part === 'del' || part === 'all') {
    await step('delete free', async () => {
      await openAdd(); await fillBase('Gate B Sil', '20');
      await dlg().getByRole('button', { name: 'Əlavə et' }).click(); await wait(1200);
      await openEdit('Gate B Sil');
      await dlg().getByRole('button', { name: 'Sil' }).click(); await wait(600);
      show('ask free', await info());
      await page.keyboard.press('Escape'); await wait(300);
      show('ask after Escape', (await info())?.title ?? (await info())?.text?.[0] ?? null);
      if (!(await info())) { await openEdit('Gate B Sil'); await dlg().getByRole('button', { name: 'Sil' }).click(); await wait(600); }
      seen.writes.splice(0);
      await page.locator('[role=dialog], [role=alertdialog]').last().getByRole('button', { name: 'Sil' }).dblclick(); await wait(1500);
      show('delete free dblclick', { writes: seen.writes.splice(0), toasts: await toasts(), dialog: (await info())?.text?.[0] ?? null, rows: (await rowsText()).map((r) => r.split(' | ')[0]) });
      if (await info()) { await page.keyboard.press('Escape'); await wait(300); }
    });
    for (const n of ['Göylərdən', 'Həmyəlidən gələnlər', 'Yığım fəhləsi']) {
      await step(`delete ${n}`, async () => {
        await openEdit(n);
        await dlg().getByRole('button', { name: 'Sil' }).click(); await wait(800);
        show(`ask ${n}`, await info());
        await page.keyboard.press('Escape'); await wait(300);
        if (await info()) { await page.keyboard.press('Escape'); await wait(300); }
      });
    }
  }
  show('/v1 >= 400', [...new Set(seen.bad)]);
  show('console errors', seen.errors);
} finally {
  await browser.close();
}
