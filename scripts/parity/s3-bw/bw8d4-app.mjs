// Group BW8d sub-slice BW8d4 (docs/inventory/drafts/bw8d-farm-settings-users.md D4-1 .. D4-19): «Sistem girişi &
// Rollar» on the backend users contract, measured on http://localhost:5173 (dev server: npx vite). One page for the
// Sahib (the MSW database lives in the page): the table (order, scope, status, kassa, employee link), a create (body =
// openapi keys, the note field «tezliklə»), a taken e-mail, an edit of the scope (body), the kassa modal of the edited
// scope, the status switch, the account actions (resend twice, unlock, reset); then the readers of `/me` (the farm
// switcher of the Sahib, the operator and the manager). Prints every users write with its body, every /v1 answer >= 400,
// every console error, overflow. Usage: node scripts/parity/s3-bw/bw8d4-app.mjs [width] > scripts/parity/s3-bw/out/bw8d4-app-<width>.txt
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const wait = (p, ms = 500) => p.waitForTimeout(ms);
let page;
const step = async (tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
    await page.keyboard.press('Escape').catch(() => {});
    await wait(page, 400);
  }
};
const toasts = (p) =>
  p.evaluate(() => [...document.querySelectorAll('[data-toast]')].map((x) => x.innerText.replace(/\n/g, ' ').trim()));
const overflow = (p) =>
  p.evaluate(() => {
    const d = [...document.querySelectorAll('[role=dialog]')].at(-1);
    const scrollers = d
      ? [d, ...d.querySelectorAll('*')].filter(
          (e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflowX !== 'visible',
        )
      : [];
    return {
      page: document.documentElement.scrollWidth > document.documentElement.clientWidth,
      dialogScrollX: scrollers.map((e) => `${e.tagName}.${String(e.className).slice(0, 40)} ${e.scrollWidth}/${e.clientWidth}`),
    };
  });
/** Every users row: name, role, scope, status (switch state + badge), kassa, employee. */
const rows = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('table[aria-label="İstifadəçilər"] tbody tr')].map((tr) => {
      const cells = [...tr.querySelectorAll('td')];
      const sw = cells[3]?.querySelector('[role=switch]');
      const status = `${sw ? `switch=${sw.getAttribute('aria-checked')} ` : ''}${cells[3]?.innerText.trim() ?? ''}`;
      return [
        cells[0]?.querySelector('p')?.textContent,
        cells[1]?.innerText.trim(),
        cells[2]?.innerText.trim(),
        status.trim(),
        cells[4]?.innerText.trim(),
        cells[5]?.innerText.trim(),
      ].join(' | ');
    }),
  );
const rowOf = (p, name) => p.locator('tr').filter({ has: p.locator('td p', { hasText: name }) });
const openEdit = async (p, name) => {
  await rowOf(p, name).getByRole('button', { name: `Redaktə et: ${name}` }).click();
  await wait(p, 700);
  return p.getByRole('dialog', { name: 'Redaktə — istifadəçi' });
};
const cancel = async (d) => {
  await d.getByRole('button', { name: 'Ləğv et' }).click();
  await wait(page, 600);
};
const DECLARED = {
  'POST /v1/users': 'clientUuid email name role scope',
  'PATCH /v1/users/{id}': 'name role scope updatedAt',
};

/** Logs users writes (with the body and its key check), /v1 answers >= 400 and console errors of a page. */
function watch(p) {
  const log = { bad: [], writes: [] };
  p.on('request', (r) => {
    const url = new URL(r.url());
    if (!url.pathname.startsWith('/v1/users') || r.method() === 'GET') return;
    let body = null;
    try {
      body = r.postDataJSON();
    } catch {}
    const op = `${r.method()} ${url.pathname.replace(/\/v1\/users\/[^/]+/, '/v1/users/{id}')}`;
    const keys = body ? Object.keys(body).toSorted().join(' ') : '';
    const check = DECLARED[op] ? (keys === DECLARED[op] ? ' keys=openapi' : ` KEYS DIFFER (${keys})`) : '';
    log.writes.push(`${r.method()} ${url.pathname}${body ? ` ${JSON.stringify(body)}` : ''}${check}`);
  });
  p.on('response', async (r) => {
    if (r.url().includes('/v1/') && r.status() >= 400) {
      let body = '';
      try {
        body = (await r.text()).slice(0, 160);
      } catch {}
      log.bad.push(`${r.status()} ${r.request().method()} ${r.url().replace(/^https?:\/\/[^/]+/, '')} ${body}`);
    }
  });
  p.on('console', (m) => {
    if (m.type() === 'error') log.bad.push(`console: ${m.text().slice(0, 200)}`);
  });
  return log;
}

page = await openApp(browser, '/registry/users', width, 900, 'sahib@shoomla.az');
const log = watch(page);
await page.reload();
await page.waitForLoadState('networkidle');
await page.locator('td p', { hasText: 'Elçin Şəfa' }).waitFor({ timeout: 60_000 });
await wait(page, 1000);
console.log(`== width ${width} ==`);

await step('D4-1 .. D4-4 the table', async () => {
  show('rows', await rows(page));
  show('overflow users', await overflow(page));
});

await step('D4-5, D4-8 create Leyla Əliyeva, Mühasib, Quba', async () => {
  await page.getByRole('button', { name: 'Yeni istifadəçi' }).click();
  await wait(page, 700);
  const d = page.getByRole('dialog', { name: 'Yeni istifadəçi' });
  const note = d.getByLabel(/^Qeyd/);
  show('D4-8 note', {
    disabled: await note.isDisabled(),
    title: await note.evaluate((el) => el.closest('[title]')?.getAttribute('title') ?? null),
  });
  show('overflow create', await overflow(page));
  await d.getByLabel(/^Ad Soyad/).fill('Leyla Əliyeva');
  await d.getByLabel(/^E-poçt/).fill('leyla.eliyeva@shoomla.az');
  await d.getByLabel(/^Rol/).selectOption('ACCOUNTANT');
  await d.getByRole('checkbox', { name: 'Bütün bağlar' }).click();
  await d.getByRole('checkbox', { name: 'Quba Bağı' }).click();
  await d.getByRole('button', { name: 'Əlavə et' }).click();
  await wait(page, 1500);
  show('D4-5 toasts', await toasts(page));
  show('rows after create', (await rows(page)).slice(0, 2));
});

await step('D4-9 a taken e-mail', async () => {
  await page.getByRole('button', { name: 'Yeni istifadəçi' }).click();
  await wait(page, 700);
  const d = page.getByRole('dialog', { name: 'Yeni istifadəçi' });
  await d.getByLabel(/^Ad Soyad/).fill('QA Canlı');
  await d.getByLabel(/^E-poçt/).fill('Menecer@Shoomla.AZ');
  await d.getByLabel(/^Rol/).selectOption('VIEWER');
  await d.getByRole('button', { name: 'Əlavə et' }).click();
  await wait(page, 1200);
  show('D4-9 dialog texts', (await d.innerText()).split('\n').filter((line) => /e-poçt/i.test(line)));
  await cancel(d);
});

await step('D4-12 edit Rəşad: Menecer, Quba + Şamaxı', async () => {
  const d = await openEdit(page, 'Rəşad Hüseynov');
  await d.getByLabel(/^Rol/).selectOption('MANAGER');
  await d.getByRole('checkbox', { name: 'Şamaxı Bağı' }).click();
  await d.getByRole('button', { name: 'Yadda saxla' }).click();
  await wait(page, 1500);
  show('D4-12 toasts', await toasts(page));
  show('Rəşad row', await rows(page).then((all) => all.filter((r) => r.startsWith('Rəşad'))));
});

await step('kassa modal of the edited scope (Rəşad: Quba + Şamaxı)', async () => {
  await rowOf(page, 'Rəşad Hüseynov').getByRole('button', { name: /^Kassa icazəsi/ }).click();
  await wait(page, 1300);
  const d = page.getByRole('dialog', { name: 'Kassa icazəsi' });
  show('kassa groups', await d.evaluate((el) => [...el.querySelectorAll('[role=group]')].map((g) => g.getAttribute('aria-label'))));
  show('overflow kassa', await overflow(page));
  await d.getByRole('button', { name: 'Bağla' }).click();
  await wait(page, 600);
});

await step('D4-15 Tural off (confirm)', async () => {
  await rowOf(page, 'Tural Quliyev').getByRole('switch').click();
  await wait(page, 600);
  const ask = page.getByRole('dialog', { name: '«Tural Quliyev» deaktiv edilsin?' });
  await ask.getByRole('button', { name: 'Deaktiv et' }).click();
  await wait(page, 1300);
  show('D4-15 toasts', await toasts(page));
  show('Tural row', await rows(page).then((all) => all.filter((r) => r.startsWith('Tural'))));
});

await step('D4-17 Aysel: resend, then again (429)', async () => {
  const d = await openEdit(page, 'Aysel Quliyeva');
  await d.getByRole('button', { name: 'Dəvəti yenidən göndər' }).click();
  await wait(page, 1200);
  show('resend 1 toasts', await toasts(page));
  await d.getByRole('button', { name: 'Dəvəti yenidən göndər' }).click();
  await wait(page, 1200);
  show('resend 2 toasts', await toasts(page));
  show('overflow edit', await overflow(page));
  await cancel(d);
});

await step('D4-16 Elşən unlock', async () => {
  const d = await openEdit(page, 'Elşən Quliyev');
  show('Elşən note', await d.getByLabel(/^Qeyd/).inputValue());
  show('Elşən lock line', (await d.innerText()).split('\n').filter((line) => /kilidli/.test(line)));
  await d.getByRole('button', { name: 'Kilidi aç' }).click();
  await wait(page, 1200);
  show('unlock toasts', await toasts(page));
  await cancel(d);
  show('Elşən row', await rows(page).then((all) => all.filter((r) => r.startsWith('Elşən'))));
});

await step('D4-18 Nigar reset link', async () => {
  const d = await openEdit(page, 'Nigar Həsənova');
  await d.getByRole('button', { name: 'Reset linki göndər' }).click();
  await wait(page, 1200);
  show('reset toasts', await toasts(page));
  await cancel(d);
});

await step('reader: the Sahib farm switcher', async () => {
  await page.getByRole('button', { name: /Bağı|Bağ|bağlar/ }).first().click();
  await wait(page, 500);
  show('Sahib switcher', await page.getByRole('option').allInnerTexts().catch(() => []));
  show('Sahib switcher items', await page.locator('[role=listbox] li, [role=menu] [role=menuitem], [role=menuitemradio]').allInnerTexts());
  await page.keyboard.press('Escape');
});

show('users writes', log.writes.splice(0));
show('problems', log.bad.splice(0));

for (const email of ['operator@shoomla.az', 'menecer@shoomla.az']) {
  page = await openApp(browser, '/', width, 900, email);
  const other = watch(page);
  await page.reload();
  await page.waitForLoadState('networkidle');
  await wait(page, 900);
  await step(`/me reader ${email}: the farm switcher`, async () => {
    await page.getByRole('button', { name: /Bağı|Bağ|bağlar/ }).first().click();
    await wait(page, 500);
    show(`${email} switcher items`, await page.locator('[role=listbox] li, [role=menu] [role=menuitem], [role=menuitemradio], [role=option]').allInnerTexts());
    await page.keyboard.press('Escape');
    show('overflow', await overflow(page));
  });
  show(`${email} problems`, other.bad);
}
await browser.close();
