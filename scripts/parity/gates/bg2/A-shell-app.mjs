// Gate BG2 checker A: header farm switcher and «Yeni bağ» (AU3, BW8d5 D5-*), the search box (AU5), per role, and the
// readers of a new farm (AU pre-gate R3). App only. Usage: node scripts/parity/gates/bg2/A-shell-app.mjs [width]
import { box, chromium, dialog, dialogText, flush, go, open, overflow, pickFarm, show, switcher, toastAfter, tr, wait } from './lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const menuInfo = (page) =>
  page.evaluate(() => {
    const m = document.querySelector('[role=menu]');
    if (!m) return null;
    const r = m.getBoundingClientRect();
    return {
      box: `${Math.round(r.width)}x${Math.round(r.height)} at y ${Math.round(r.y)}`,
      rows: [...m.querySelectorAll('[role=menuitemradio], [role=menuitem]')].map((row) => {
        const rr = row.getBoundingClientRect();
        const dot = row.querySelector('span[aria-hidden]');
        return `${row.innerText.replace(/\n/g, ' | ')} :: ${Math.round(rr.height)}h ${row.getAttribute('data-state') ?? ''} bg ${getComputedStyle(row).backgroundColor}${dot ? ` dot ${getComputedStyle(dot).backgroundColor}` : ''}`;
      }),
    };
  });
const searchBox = (page) =>
  page.evaluate(() => {
    const i = document.querySelector('header input[type=search]');
    if (!i) return 'absent';
    const r = i.closest('label')?.getBoundingClientRect();
    return { visible: i.getClientRects().length > 0, disabled: i.disabled, placeholder: i.placeholder, title: i.closest('[title]')?.getAttribute('title') ?? null, box: r ? `${Math.round(r.width)}x${Math.round(r.height)}` : null };
  });

try {
  for (const role of ['sahib', 'menecer', 'muhasib', 'aqronom', 'operator', 'baxis', 'yeni', 'sezon', 'sezonbaxis', 'teskilat', 'bos']) {
    const { context, page, log } = await open(browser, { email: `${role}@shoomla.az`, width });
    console.log(`== ${role} @${width} ${new URL(page.url()).pathname}`);
    show('button', { label: await switcher(page).innerText(), box: await box(switcher(page)) });
    show('search', await searchBox(page));
    await switcher(page).click();
    await wait(page, 400);
    show('menu', await menuInfo(page));
    await page.keyboard.press('Escape');
    await wait(page, 300);
    show('after Escape open', Boolean(await menuInfo(page)));
    flush(role, log);
    await context.close();
  }

  console.log(`== Yeni bağ form, sahib @${width}`);
  {
    const { context, page, log } = await open(browser, { email: 'sahib@shoomla.az', width, path: '/finance' });
    await pickFarm(page, 'Bütün bağlar');
    await switcher(page).click();
    await wait(page, 300);
    const item = page.getByRole('menuitem', { name: tr('shell.farmCreate.open') });
    show('item box', await box(item));
    await item.click();
    await wait(page, 500);
    const card = dialog(page);
    show('form', { box: await box(card), text: await dialogText(page) });
    const name = page.getByLabel(tr('shell.farmCreate.name'));
    const save = page.getByRole('button', { name: tr('shell.farmCreate.save') });
    show('name attrs', { maxLength: await name.getAttribute('maxlength'), ph: await name.getAttribute('placeholder') });
    for (const v of ['', 'A', '  A  ', 'AB', ' A B ']) {
      await name.fill(v);
      await wait(page, 400);
      show(`gate «${v}»`, { disabled: await save.isDisabled(), bg: await save.evaluate((b) => getComputedStyle(b).backgroundColor), cursor: await save.evaluate((b) => getComputedStyle(b).cursor) });
    }
    await name.fill('A');
    await name.press('Enter');
    await wait(page, 300);
    show('Enter at «A»', { posts: log.writes.filter((w) => w.startsWith('POST /v1/farms')).length });
    await page.keyboard.press('Escape');
    await wait(page, 300);
    show('after Escape open', (await dialog(page).count()) > 0);
    await switcher(page).click();
    await item.click();
    await wait(page, 400);
    show('reopen name', await name.inputValue());
    await page.mouse.click(5, 880);
    await wait(page, 300);
    show('after outside click open', (await dialog(page).count()) > 0);
    await switcher(page).click();
    await item.click();
    await wait(page, 400);
    await name.fill('quba bağı');
    await save.click();
    await wait(page, 600);
    show('used name «quba bağı»', { text: await dialogText(page), bad: log.bad });
    await name.fill('QUBA BAĞI');
    await save.click();
    await wait(page, 600);
    show('used name «QUBA BAĞI»', { text: await dialogText(page) });
    await name.fill('Quba Bagi');
    await save.click();
    await wait(page, 600);
    show('«Quba Bagi» (no ğ)', { open: (await dialog(page).count()) > 0, text: await dialogText(page) });
    if (await dialog(page).count()) {
      await name.fill(' AU Xaçmaz Bağı ');
      await page.getByLabel(tr('shell.farmCreate.region'), { exact: false }).fill(' Xaçmaz rayonu ');
      await save.dblclick();
    }
    await page.waitForLoadState('networkidle');
    await wait(page, 800);
    show('after save', { url: new URL(page.url()).pathname, label: await switcher(page).innerText(), toasts: await toastAfter(page), posts: log.writes.filter((w) => w.startsWith('POST /v1/farms')), main: (await page.locator('main').innerText()).split('\n').slice(0, 12) });
    await switcher(page).click();
    await wait(page, 300);
    show('menu after save', await menuInfo(page));
    await page.keyboard.press('Escape');
    // limit
    for (const n of ['Qəbələ Bağı', 'Lənkəran Bağı', 'Şəki Bağı']) {
      await switcher(page).click();
      await page.getByRole('menuitem', { name: tr('shell.farmCreate.open') }).click();
      await wait(page, 300);
      await name.fill(n);
      await save.click();
      await wait(page, 800);
      show(`create «${n}»`, { open: (await dialog(page).count()) > 0, text: await dialogText(page), bad: log.bad.slice(-1) });
      if (await dialog(page).count()) {
        await name.fill(`${n} 2`);
        await wait(page, 200);
        show('limit text after an edit', await dialogText(page));
        await page.getByRole('button', { name: tr('shell.farmCreate.cancel') }).click();
        break;
      }
    }
    // readers of the new farms
    await go(page, '/registry/users');
    const newUser = page.getByRole('button', { name: /Yeni istifadəçi/ });
    if (await newUser.count()) {
      await newUser.first().click();
      await wait(page, 500);
      const allBox = dialog(page).getByRole('checkbox', { name: /Bütün bağlar/ }).or(dialog(page).getByRole('switch', { name: /Bütün bağlar/ }));
      if (await allBox.count()) { await allBox.first().click(); await wait(page, 300); }
      show('user form farms', await dialogText(page));
      await page.keyboard.press('Escape');
    }
    show('overflow', await overflow(page));
    flush('form', log);
    await context.close();
  }

  console.log(`== archived farm row and notice, sahib @${width}`);
  {
    const { context, page, log } = await open(browser, { email: 'sahib@shoomla.az', width, path: '/registry/tasks' });
    await page.getByRole('table').waitFor();
    await pickFarm(page, 'Şamaxı Bağı');
    show('fixtures module', await page.evaluate(async () => {
      // The exact module URL the app loaded (an HMR update adds ?t=…; a bare import would be another instance).
      const urls = performance.getEntriesByType('resource').map((e) => e.name).filter((n) => n.includes('/src/mocks/fixtures.ts'));
      const mod = await import(urls.at(-1) ?? '/src/mocks/fixtures.ts');
      mod.FARMS.find((farm) => farm.id === 'f2').status = 'ARCHIVED';
      return urls;
    }));
    // As FX3b: a write on the (still shown active) farm meets 422 F09-1, then a switch re-reads /me.
    const budama = page.locator('tbody tr').filter({ has: page.getByRole('cell', { name: 'Budama', exact: true }) });
    await budama.getByRole('button', { name: tr('registry.catalog.tasks.material.toggleOff') }).click();
    await wait(page, 500);
    show('toast of the F09-1 write', await toastAfter(page));
    await pickFarm(page, 'Quba Bağı');
    await switcher(page).click();
    await wait(page, 300);
    show('menu with archived f2', await menuInfo(page));
    await page.keyboard.press('Escape');
    await pickFarm(page, 'Şamaxı Bağı');
    for (const path of ['/registry/tasks', '/registry/customers', '/registry/config', '/registry/users', '/orchards', '/plantings', '/field-work', '/materials', '/finance', '/']) {
      await go(page, path);
      const r = await page.evaluate((notice) => {
        const main = document.querySelector('main') ?? document.body;
        const vis = (e) => e.getClientRects().length > 0;
        return {
          notice: main.innerText.includes(notice),
          roleNotice: main.innerText.includes('rolunuz yalnız baxışdır'),
          writes: [...new Set([...main.querySelectorAll('button')].filter(vis).map((b) => (b.getAttribute('aria-label') || b.innerText || '').trim()).filter((t) => /^(\+|Yeni|Əlavə|Plan|Kvartal əlavə|Məsrəf|Gəlir|Kassa|Sərmayə|İmport|Redaktə|Sil|Tamamla)/.test(t)))].slice(0, 10),
          switches: [...main.querySelectorAll('[role=switch]')].filter(vis).filter((s) => !s.disabled).length,
          inputs: [...main.querySelectorAll('input:not([type=search]), select')].filter(vis).filter((s) => !s.disabled).length,
        };
      }, tr('shell.archivedFarmNotice').slice(0, 30));
      show(`archived ${path}`, r);
    }
    show('overflow', await overflow(page));
    flush('archived', log);
    await context.close();
  }
} finally {
  await browser.close();
}
