// Fix agent F2, round 1 gate findings: the builder's live run of every changed control at one width.
// BG2 G-1 «Yeni bağ» look-alike note and the used-name refusal; BG3 G-25 «Sezonu bağla» with the close-checks read 404;
// BG1b G-45 the Gəlir «Müştəri» picker note; BG1b G-49 / G-50 the party import preview; BG3 G-12 the irrigation journal
// with the responsible employee deleted; BG1b G-48 the land row after a sort rename. Each section in its own page (the
// mock lives in the page). Prints texts, rects, /v1 >= 400, console errors and the page overflow.
// Usage: node scripts/parity/gates/fix-r1-f2/f2-live.mjs [width] [section] > <scratchpad>/f2-live-<width>.txt
import { openApp } from '../../proto.mjs';
import { launch } from '../bg3/lock.mjs';

const API = 'http://localhost:3000/v1';
const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const wait = (p, ms = 600) => p.waitForTimeout(ms);
// Optional second argument: run only the sections whose tag holds it (e.g. «G-48»).
const only = process.argv[3];
const step = async (tag, fn) => {
  if (only && !tag.includes(only)) return;
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
  }
};
const overflow = (p) =>
  p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const lines = (text) => text.split('\n').map((t) => t.trim()).filter(Boolean);
async function go(page, path) {
  await page.evaluate((to) => {
    window.history.pushState({}, '', to);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, path);
  await page.waitForLoadState('networkidle');
  await wait(page, 900);
}
function watch(page) {
  const log = { bad: [], errors: [], auth: null };
  page.on('console', (m) => m.type() === 'error' && log.errors.push(m.text().slice(0, 160)));
  page.on('request', (r) => {
    const h = r.headers().authorization;
    if (h && r.url().startsWith(API)) log.auth = h;
  });
  page.on('response', (r) => {
    const u = new URL(r.url());
    if (u.pathname.startsWith('/v1/') && r.status() >= 400)
      log.bad.push(`${r.status()} ${r.request().method()} ${u.pathname}`);
  });
  return log;
}
async function api(page, auth, method, path, body) {
  return page.evaluate(
    async ([url, verb, header, payload]) => {
      const response = await fetch(url, {
        method: verb,
        headers: { Authorization: header, 'Content-Type': 'application/json' },
        ...(payload === undefined ? {} : { body: JSON.stringify(payload) }),
      });
      const text = await response.text();
      return { status: response.status, json: text ? JSON.parse(text) : null };
    },
    [`${API}${path}`, method, auth, body],
  );
}
/** Adds MSW handlers to the page's worker (page.route cannot see service-worker answers). */
async function useHandlers(page, kind) {
  await page.evaluate(async (which) => {
    const src = await (await fetch('/src/mocks/handlers/plantings.ts')).text();
    const mswUrl = src.match(/from "(\/node_modules\/\.vite\/deps\/msw\.js\?v=[^"]+)"/)[1];
    const { http, HttpResponse } = await import(mswUrl);
    const url = performance
      .getEntriesByType('resource')
      .map((e) => e.name)
      .find((n) => n.includes('/src/mocks/browser.ts'));
    const { worker } = await import(new URL(url).pathname + new URL(url).search);
    if (which === 'close-404')
      worker.use(
        http.get('*/v1/seasons/:id/close-checks', () =>
          HttpResponse.json({ error: { code: 'NOT_FOUND', message: 'Cannot GET', requestId: 'f2' } }, { status: 404 }),
        ),
      );
  }, kind);
}

const browser = await launch();
try {
  await step('BG2 G-1 «Yeni bağ»', async () => {
    const page = await openApp(browser, '/orchards', width);
    const log = watch(page);
    await wait(page, 1000);
    const openForm = async () => {
      await page.getByRole('button', { name: /^Bağ seçimi/ }).click();
      await page.getByRole('menuitem', { name: 'Yeni bağ yarat' }).click();
      const dialog = page.getByRole('dialog', { name: 'Yeni bağ' });
      await dialog.waitFor();
      return dialog;
    };
    let dialog = await openForm();
    const name = dialog.getByLabel('Bağın adı', { exact: false });
    await name.fill('QUBA BAĞI');
    await wait(page, 300);
    show('B-18 note before save', await dialog.locator('p[role=status]').count());
    await dialog.getByRole('button', { name: 'Bağı yarat' }).click();
    await wait(page, 1200);
    show('B-18 after save', lines(await dialog.innerText()));
    await name.fill('Quba Bagi');
    await wait(page, 300);
    const note = dialog.locator('p[role=status]');
    show('B-17 note', await note.innerText());
    show('B-17 note style', await note.evaluate((el) => {
      const r = el.getBoundingClientRect();
      const s = getComputedStyle(el);
      return { rect: `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`, color: s.color, size: s.fontSize };
    }));
    show('B-17 dialog rect', await dialog.evaluate((el) => { const r = el.getBoundingClientRect(); return `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`; }));
    await dialog.getByRole('button', { name: 'Bağı yarat' }).click();
    await wait(page, 1500);
    show('B-17 dialog open after save', await page.getByRole('dialog', { name: 'Yeni bağ' }).count());
    show('B-17 switcher', await page.getByRole('button', { name: /^Bağ seçimi/ }).innerText());
    show('overflow', await overflow(page));
    show('/v1 >= 400', log.bad);
    show('console', log.errors);
    await page.context().close();
  });

  await step('BG3 G-25 «Sezonu bağla» close-checks 404', async () => {
    const page = await openApp(browser, '/plantings', width);
    const log = watch(page);
    await useHandlers(page, 'close-404');
    await go(page, '/plantings');
    await page.getByRole('button', { name: 'İdarə et ›' }).first().click();
    const seasons = page.getByRole('region', { name: 'Sezonlar' });
    await seasons.waitFor();
    await wait(page, 1200);
    await seasons.getByRole('button', { name: 'Sezonu bağla', exact: true }).first().click();
    const dialog = page.getByRole('dialog').last();
    await dialog.waitFor();
    await wait(page, 1500);
    show('F4-14b dialog', lines(await dialog.innerText()));
    show('F4-14b alerts', await dialog.locator('[role=alert]').count());
    show('F4-14b dash', await dialog.locator('p', { hasText: /^—$/ }).evaluateAll((els) => els.map((el) => {
      const r = el.getBoundingClientRect();
      return { rect: `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`, color: getComputedStyle(el).color };
    })));
    const ok = dialog.getByRole('button', { name: 'Sezonu bağla', exact: true });
    show('save disabled, no reason', await ok.isDisabled());
    await dialog.getByRole('textbox').last().fill('abc');
    await wait(page, 300);
    show('save disabled, «abc»', await ok.isDisabled());
    show('overflow', await overflow(page));
    show('/v1 >= 400', log.bad);
    show('console (404 expected)', log.errors.filter((e) => !/404/.test(e)));
    await page.context().close();
  });

  await step('BG1b G-45 Gəlir «Müştəri» note', async () => {
    const page = await openApp(browser, '/finance?tab=income', width);
    const log = watch(page);
    await wait(page, 1000);
    await page.getByRole('button', { name: 'Yeni gəlir', exact: true }).first().click();
    const dialog = page.getByRole('dialog', { name: 'Yeni gəlir' });
    await dialog.waitFor();
    const picker = dialog.getByRole('combobox', { name: /^Müştəri/ });
    for (const text of ['aaf meyvə  mmc', 'Aaf Meyvə MMC.', 'Bakı Marketleri-ASC', 'aaf meyvə mmc', 'Aaf Meyve MMC']) {
      await picker.click();
      await picker.fill(text);
      await wait(page, 300);
      show(`O-17 «${text}»`, await page.evaluate(() => {
        const box = document.querySelector('[role=listbox]')?.parentElement;
        const note = box?.querySelector('p[role=status]');
        const r = note?.getBoundingClientRect();
        return {
          note: note?.innerText.trim() ?? null,
          noteRect: r ? `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}` : null,
          add: box?.querySelector('button')?.innerText.trim() ?? null,
        };
      }));
    }
    show('overflow', await overflow(page));
    show('/v1 >= 400', log.bad);
    show('console', log.errors);
    await page.context().close();
  });

  await step('BG1b G-49 / G-50 party import', async () => {
    const page = await openApp(browser, '/registry/customers', width);
    const log = watch(page);
    await wait(page, 1000);
    const files = {
      'S13-19 repeat': 'Ad;Növ\nF13 Yeni Alıcı;\nAb;\nF13 Yeni Alıcı;\nab;',
      'S13-20 Növ': 'Ad;Növ\nNöv Bir;Şirkət\nNöv İki;hüquqi\nNöv Üç;FİZİKİ',
      'S13-21 refused file': 'Ad;Növ;Telefon;Ünvan;VÖEN;Qeyd\n;;;;;x\nBAKI MARKETLƏRİ ASC;;\nS21 Yeni Bir;;\nS21 Yeni İki;;',
    };
    for (const [tag, text] of Object.entries(files)) {
      await page.getByRole('button', { name: 'İmport' }).first().click();
      const dialog = page.getByRole('dialog');
      await dialog.waitFor();
      await dialog.getByRole('textbox').fill(text);
      await wait(page, 2500);
      show(tag, await dialog.evaluate((root) => {
        const list = root.querySelector('ul, ol');
        const items = list ? [...list.querySelectorAll('li')].map((li) => [...li.children].map((c) => c.textContent).join(' ').slice(0, 170)) : [];
        const counts = [...root.querySelectorAll('*')].map((el) => el.textContent).find((v) => /^\d+ yeni · /.test(v ?? '')) ?? null;
        const save = [...root.querySelectorAll('button')].find((b) => /^Yaz — /.test(b.textContent ?? ''));
        return { counts, items, save: save ? `${save.textContent} disabled=${save.disabled}` : null, overflowX: root.scrollWidth > root.clientWidth };
      }));
      await page.keyboard.press('Escape');
      await wait(page, 500);
      if (await page.getByRole('dialog').count()) await page.getByRole('button', { name: /^(Bağla|İmtina|Ləğv)$/ }).first().click();
      await wait(page, 400);
    }
    show('overflow', await overflow(page));
    show('/v1 >= 400 (422 IM-rows expected on S13-21)', log.bad);
    show('console', log.errors.filter((e) => !/422/.test(e)));
    await page.context().close();
  });

  await step('BG3 G-12 irrigation journal, employee deleted', async () => {
    const page = await openApp(browser, '/irrigation', width);
    const log = watch(page);
    await wait(page, 1000);
    await go(page, '/registry/staff');
    const staff = await api(page, log.auth, 'GET', '/employees?farmId=f1&limit=100');
    const row = staff.json?.data?.find((item) => item.id === 'emp-f1-1');
    show('employee before', row ? `${row.name} ${row.surname ?? ''}` : null);
    const removed = await api(page, log.auth, 'DELETE', '/employees/emp-f1-1?farmId=f1');
    show('DELETE employee', removed.status);
    await go(page, '/irrigation');
    await page.getByRole('tab', { name: 'Jurnal' }).click();
    await wait(page, 1200);
    const text = lines(await page.locator('main').innerText());
    show('B-36 rows', text.filter((t) => /məsul:/.test(t)).slice(0, 8));
    show('overflow', await overflow(page));
    show('/v1 >= 400', log.bad);
    show('console', log.errors);
    await page.context().close();
  });

  await step('BG1b G-48 land row after a sort rename', async () => {
    const page = await openApp(browser, '/orchards', width);
    const log = watch(page);
    await wait(page, 1000);
    await go(page, '/registry/customers');
    // The seeded sorts are base sorts (never renamed): a user sort «F2 Sort» planted on Şamaxı f2k4 rows 1-2 (app API).
    const parcels = await api(page, log.auth, 'GET', '/parcels?farmId=f2&limit=100');
    const productId = parcels.json?.data?.find((item) => item.id === 'f2k4')?.productId;
    const sort = await api(page, log.auth, 'POST', '/varieties', { clientUuid: crypto.randomUUID(), farmId: 'f2', productId, name: 'F2 Sort' });
    const sortId = sort.json?.data?.id;
    const planted = await api(page, log.auth, 'POST', '/plantings', { clientUuid: crypto.randomUUID(), farmId: 'f2', parcelId: 'f2k4', varietyId: sortId, sectionIndex: null, rowRanges: [{ fromRow: 1, toRow: 2 }], plantDate: '2024-03-15', treeAge: 1, lifespanYears: null, mode: 'RETROSPECTIVE' });
    const renamed = await api(page, log.auth, 'PATCH', `/varieties/${sortId}`, { farmId: 'f2', updatedAt: sort.json?.data?.updatedAt, name: 'F2 Sort Yeni' });
    show('sort / planting / rename', [sort.status, planted.status, renamed.status]);
    await page.getByRole('button', { name: /^Bağ seçimi/ }).click();
    await page.getByRole('menuitemradio', { name: /Şamaxı/ }).click();
    await go(page, '/orchards');
    await wait(page, 1000);
    const body = lines(await page.locator('main').innerText());
    show('C-14 land lines with F2 Sort', body.filter((t) => /F2 Sort/.test(t)).slice(0, 8));
    await go(page, '/orchards/f2k4');
    await wait(page, 1000);
    const detail = lines(await page.locator('main').innerText());
    show('C-14 detail lines with F2 Sort (with the line before)', detail.flatMap((t, i) => (/F2 Sort/.test(t) ? [`${detail[i - 1]} | ${t}`] : [])).slice(0, 8));
    await go(page, '/plantings');
    await wait(page, 1000);
    show('C-14 Əkmələr lines with F2 Sort', lines(await page.locator('main').innerText()).filter((t) => /F2 Sort/.test(t)).slice(0, 6));
    show('overflow', await overflow(page));
    show('/v1 >= 400', log.bad);
    show('console', log.errors);
    await page.context().close();
  });
} finally {
  await browser.close();
}
