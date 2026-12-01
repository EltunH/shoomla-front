// Gate BG2 checker C: Reyestr › Tənzimləmələr per role (BW4, BW8d1, BW8d3), the term toggle (BW4 M-7), salary start,
// the Manager's staff form (BW4 M-9 .. M-12), the initial investment (BW8d5 D5-6 .. D5-11), the archived farm's
// settings (FX3b). App only. Usage: node scripts/parity/gates/bg2/C-settings-app.mjs [width] [part]
// part: roles | writes | salary | staff | capex | archived (default all)
import { chromium, dialog, dialogText, flush, go, open, overflow, pickFarm, show, toastAfter, toasts, tr, wait } from './lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const run = (name) => part === 'all' || part === name;
const browser = await chromium.launch();
const step = async (tag, fn) => { try { await fn(); } catch (e) { show(`${tag} FAILED`, String(e).split('\n')[0]); } };
const dump = (page) =>
  page.evaluate(() => {
    const main = document.querySelector('main');
    const vis = (e) => e.getClientRects().length > 0;
    const name = (e) => (e.getAttribute('aria-label') || e.innerText || e.getAttribute('placeholder') || '').trim().replace(/\s+/g, ' ').slice(0, 40);
    return {
      callouts: [...main.querySelectorAll('[role=status], [role=note], [class*="callout" i]')].filter(vis).map((e) => e.innerText.trim().slice(0, 140)),
      firstLines: main.innerText.split('\n').map((t) => t.trim()).filter(Boolean).slice(0, 6),
      inputs: [...main.querySelectorAll('input, select, textarea')].filter(vis).map((e) => `${e.type}:${name(e)}=${e.value}${e.disabled ? ' (disabled)' : ''}`),
      buttons: [...main.querySelectorAll('button')].filter(vis).filter((b) => !b.disabled).map(name).filter(Boolean),
      pressed: [...main.querySelectorAll('[aria-pressed=true]')].filter(vis).map(name),
    };
  });
const writes = (log) => log.writes.filter((w) => !w.includes('/auth/refresh'));

try {
  if (run('roles')) {
    for (const [role, all] of [['sahib', false], ['menecer', false], ['muhasib', false], ['baxis', false], ['teskilat', false], ['sezon', false], ['sezonbaxis', false], ['sahib', true], ['menecer', true], ['aqronom', false], ['operator', false]]) {
      const { context, page, log } = await open(browser, { email: `${role}@shoomla.az`, width, path: '/registry/config' });
      await step(`${role}${all ? ' all' : ''}`, async () => {
        if (all) await pickFarm(page, 'Bütün bağlar');
        console.log(`== ${role}${all ? ' «Bütün bağlar»' : ''} @${width} ${new URL(page.url()).pathname}`);
        show('dump', await dump(page));
        show('overflow', await overflow(page));
        if (role === 'menecer' || role === 'sahib') {
          await go(page, '/orchards');
          const term = await page.evaluate(() => {
            const main = document.querySelector('main');
            const el = [...main.querySelectorAll('*')].find((e) => /^TERMİNOLOGİYA$/i.test(e.innerText?.trim() ?? ''));
            const box = el?.parentElement?.parentElement ?? el?.parentElement;
            return box ? { text: box.innerText.replace(/\n+/g, ' | ').slice(0, 160), buttons: [...box.querySelectorAll('button')].map((b) => `${b.innerText.trim()}${b.disabled ? '(disabled)' : ''}${b.getAttribute('aria-pressed') ? `[${b.getAttribute('aria-pressed')}]` : ''}`) } : null;
          });
          show('term row /orchards', term);
        }
        flush(role, log);
      });
      await context.close();
    }
  }

  if (run('writes')) {
    console.log(`== Sahib writes, Quba @${width}`);
    const { context, page, log } = await open(browser, { email: 'sahib@shoomla.az', width, path: '/registry/config' });
    const input = (label) => page.getByLabel(label, { exact: true }).or(page.getByRole('textbox', { name: label, exact: true })).first();
    const errorsShown = () => page.evaluate(() => [...document.querySelectorAll('main [id$="-error"], main p[role=alert]')].filter((e) => e.getClientRects().length).map((e) => e.textContent.trim()));
    const norm = input(tr('registry.settings.rows.norm.label'));
    await step('norm', async () => {
      show('norm value', await norm.inputValue());
      await norm.click();
      await page.keyboard.press('Tab');
      await wait(page, 400);
      show('D3-12 Tab out unchanged', writes(log));
      for (const v of ['75', '', '0', '100', '12.5', 'abc', '75']) {
        log.writes.length = 0;
        await norm.fill(v);
        await norm.press('Enter');
        await wait(page, 700);
        show(`norm «${v}» Enter`, { writes: writes(log), errors: await errorsShown(), toasts: await toasts(page), value: await norm.inputValue() });
      }
      log.writes.length = 0;
      await norm.fill('76');
      await norm.press('Enter');
      await norm.press('Enter');
      await wait(page, 900);
      show('norm 76 Enter twice', { writes: writes(log) });
    });
    await step('dose / lease', async () => {
      for (const [label, values] of [[tr('registry.settings.rows.dose.label'), ['1001', '0', '15']], [tr('registry.settings.rows.lease.label'), ['367', '0', '366', '30']]]) {
        const f = input(label);
        for (const v of values) {
          log.writes.length = 0;
          await f.fill(v);
          await f.press('Enter');
          await wait(page, 700);
          show(`${label.slice(0, 20)} «${v}»`, { writes: writes(log), errors: await errorsShown() });
        }
      }
    });
    await step('pay period / day / chips', async () => {
      const d = await dump(page);
      show('pressed before', d.pressed);
      for (const name of [tr('registry.settings.payPeriods.MONTHLY'), tr('registry.settings.payPeriods.WEEKLY'), tr('registry.settings.payDays.1'), tr('registry.settings.rows.level2.alt'), tr('registry.settings.rows.level3.alt')]) {
        log.writes.length = 0;
        const b = page.getByRole('button', { name, exact: true }).first();
        if (!(await b.count())) { show(`chip «${name}»`, 'absent'); continue; }
        await b.click();
        await wait(page, 800);
        show(`chip «${name}»`, { writes: writes(log), toasts: await toasts(page), pressed: await b.getAttribute('aria-pressed') });
      }
      log.writes.length = 0;
      const again = page.getByRole('button', { name: tr('registry.settings.payPeriods.WEEKLY'), exact: true }).first();
      await again.click();
      await wait(page, 600);
      show('same chip again', { writes: writes(log) });
    });
    show('dump after writes', await dump(page));
    show('overflow', await overflow(page));
    flush('writes', log);
    await context.close();
  }

  if (run('salary')) {
    console.log(`== salary start @${width}`);
    const { context, page, log } = await open(browser, { email: 'sahib@shoomla.az', width, path: '/registry/config' });
    await step('salary', async () => {
      for (const farm of ['Quba Bağı', 'Şamaxı Bağı']) {
        await pickFarm(page, farm);
        const month = page.locator('main input[type=month]');
        show(`${farm} salary row`, { input: await month.count(), attrs: (await month.count()) ? await month.evaluate((e) => ({ min: e.min, max: e.max, value: e.value, disabled: e.disabled })) : null, text: (await page.locator('main').innerText()).split('\n').filter((l) => /Maaş uçotu|yazılmayıb|-dən ·|dəyişdirilmir/.test(l)) });
        if (await month.count()) {
          const ask = page.getByRole('button', { name: tr('registry.settings.salaryStart.ask') });
          for (const v of ['2099-01', '2023-01']) {
            await month.fill(v);
            await wait(page, 300);
            show(`month ${v}`, { askDisabled: await ask.isDisabled().catch(() => 'n/a'), errors: (await page.locator('main').innerText()).split('\n').filter((l) => /seçilə bilməz|arası ay/.test(l)) });
            if (!(await ask.isDisabled().catch(() => true))) {
              await ask.click();
              await wait(page, 400);
              show('confirm', await dialogText(page));
              const yes = dialog(page).getByRole('button').last();
              log.writes.length = 0;
              await yes.click();
              await wait(page, 900);
              show(`after confirm ${v}`, { writes: writes(log), bad: log.bad.slice(-1), toasts: await toasts(page), dialog: await dialogText(page), errors: (await page.locator('main').innerText()).split('\n').filter((l) => /arası ay|seçilə bilməz/.test(l)) });
              if (await dialog(page).count()) await page.keyboard.press('Escape');
            }
          }
          const now = new Date();
          const cur = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
          await month.fill(cur);
          await wait(page, 300);
          if (!(await ask.isDisabled())) {
            await ask.click();
            await wait(page, 400);
            log.writes.length = 0;
            await dialog(page).getByRole('button').last().dblclick();
            await wait(page, 1000);
            show(`after confirm ${cur} (double click)`, { writes: writes(log), toasts: await toasts(page), text: (await page.locator('main').innerText()).split('\n').filter((l) => /-dən ·|dəyişdirilmir/.test(l)) });
          }
        }
      }
    });
    flush('salary', log);
    await context.close();
  }

  if (run('staff')) {
    for (const role of ['menecer', 'muhasib']) {
      console.log(`== ${role} staff form @${width}`);
      const { context, page, log } = await open(browser, { email: `${role}@shoomla.az`, width, path: '/registry/staff' });
      for (const [farm, person] of [['Quba Bağı', 'Elşən Quliyev'], ['Şamaxı Bağı', 'Tural Həsənov'], ['Quba Bağı', 'Kamran Əliyev']]) {
        await step(person, async () => {
          await pickFarm(page, farm);
          const btn = page.getByRole('button', { name: `Redaktə et: ${person}` }).or(page.locator('main li, main tr').filter({ hasText: person }).getByRole('button', { name: /Redaktə/ })).first();
          await btn.click();
          await wait(page, 600);
          const d = await page.evaluate(() => {
            const dlg = [...document.querySelectorAll('[role=dialog]')].at(-1);
            const vis = (e) => e.getClientRects().length > 0;
            return {
              fields: [...dlg.querySelectorAll('input, select')].filter(vis).map((e) => `${e.type}:${e.labels?.[0]?.innerText.trim().replace(/\s+/g, ' ').slice(0, 24) ?? ''}=${e.value}${e.disabled ? ' (disabled)' : ''}${e.tagName === 'SELECT' ? ` [${[...e.options].map((o) => o.text).join('/')}]` : ''}`),
              hints: dlg.innerText.split('\n').filter((l) => /dəyişir|Sahib/.test(l)),
            };
          });
          show(`${person}`, d);
          await page.keyboard.press('Escape');
          await wait(page, 300);
        });
      }
      flush(role, log);
      await context.close();
    }
  }

  if (run('capex')) {
    for (const [role, farm] of [['sahib', 'Quba Bağı'], ['sahib', 'Bütün bağlar'], ['muhasib', 'Quba Bağı'], ['menecer', 'Quba Bağı'], ['baxis', 'Quba Bağı']]) {
      console.log(`== ${role} Sərmayə ${farm} @${width}`);
      const { context, page, log } = await open(browser, { email: `${role}@shoomla.az`, width, path: '/finance' });
      await step('capex', async () => {
        await pickFarm(page, farm);
        const tab = page.getByRole('button', { name: 'Sərmayə', exact: true });
        if (!(await tab.count())) { const more = page.locator('main nav button[aria-expanded]').first(); if (await more.count()) { await more.click(); await wait(page, 300); } }
        await page.getByRole('button', { name: 'Sərmayə', exact: true }).first().click();
        await wait(page, 900);
        const head = page.locator('main h2').filter({ hasText: new RegExp(`^${tr('finance.capex.initial')}$`) }).first();
        const card = head.locator('xpath=../..');
        show('card', (await card.innerText().catch(() => '')).replace(/\n+/g, ' | '));
        show('initial-investment reads', log.reqs.filter((r) => r.includes('initial-investment')));
        const edit = head.locator('xpath=following-sibling::button');
        show('pencil', await edit.count());
        if (role === 'sahib' && (await edit.count())) {
          await edit.click();
          await wait(page, 300);
          const amount = page.getByLabel(tr('finance.capex.initial'));
          const save = card.getByRole('button', { name: tr('finance.capex.initialSave'), exact: true });
          for (const v of ['abc', '-5', '50000']) {
            log.writes.length = 0;
            await amount.fill(v);
            await save.click();
            await wait(page, 800);
            show(`amount «${v}»`, { writes: writes(log), toasts: await toasts(page), text: (await card.innerText()).replace(/\n+/g, ' | ').slice(0, 160) });
          }
          if (await edit.count()) {
            await edit.click();
            await wait(page, 300);
            log.writes.length = 0;
            await amount.fill('50000');
            await save.click();
            await wait(page, 600);
            show('same amount again', { writes: writes(log) });
            if (await edit.count()) { await edit.click(); await wait(page, 300); }
            await amount.fill('');
            await save.click();
            await wait(page, 500);
            show('cleared → confirm', await dialogText(page));
            if (await dialog(page).count()) await page.keyboard.press('Escape');
          }
        }
        show('overflow', await overflow(page));
      });
      flush(role, log);
      await context.close();
    }
  }

  if (run('archived')) {
    console.log(`== archived Şamaxı: settings, salary start, capex, lock @${width}`);
    const { context, page, log } = await open(browser, { email: 'sahib@shoomla.az', width, path: '/registry/tasks' });
    await step('archive', async () => {
      await pickFarm(page, 'Şamaxı Bağı');
      await page.evaluate(async () => {
        const urls = performance.getEntriesByType('resource').map((e) => e.name).filter((n) => n.includes('/src/mocks/fixtures.ts'));
        const mod = await import(urls.at(-1) ?? '/src/mocks/fixtures.ts');
        mod.FARMS.find((farm) => farm.id === 'f2').status = 'ARCHIVED';
      });
      const budama = page.locator('tbody tr, main li').filter({ hasText: 'Budama' }).first();
      await budama.getByRole('button', { name: tr('registry.catalog.tasks.material.toggleOff') }).click();
      await wait(page, 500);
      show('F09-1 toast', await toastAfter(page));
      await pickFarm(page, 'Quba Bağı');
      await pickFarm(page, 'Şamaxı Bağı');
      await go(page, '/registry/config');
      show('config dump', await dump(page));
      const month = page.locator('main input[type=month]');
      if (await month.count()) {
        const now = new Date();
        await month.fill(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`);
        await wait(page, 300);
        const ask = page.getByRole('button', { name: tr('registry.settings.salaryStart.ask') });
        if (!(await ask.isDisabled())) {
          await ask.click();
          await wait(page, 400);
          log.writes.length = 0;
          await dialog(page).getByRole('button').last().click();
          await wait(page, 900);
          show('archived salary start write', { writes: writes(log), bad: log.bad.slice(-1), toasts: await toasts(page) });
        }
      }
      await go(page, '/finance');
      await page.getByRole('button', { name: 'Sərmayə', exact: true }).first().click().catch(() => {});
      await wait(page, 800);
      show('archived capex pencil', await page.locator('main h2').filter({ hasText: new RegExp(`^${tr('finance.capex.initial')}$`) }).first().locator('xpath=following-sibling::button').count());
    });
    flush('archived', log);
    await context.close();
  }
} finally {
  await browser.close();
}
