// Gate BF round 1, checker A: BF3 (Q631 a, Q639 a) live in the app. A credit tara purchase without a supplier, its
// Sərmayə row and detail (every hint), «TƏCHİZATÇI YAZ» edge set, Kassa «Verəcək — kənar» «son ödəniş» before / after,
// a second write, failed requests, roles (Mühasib, Viewer, «Bütün bağlar»), an archived orchard.
// Usage: node scripts/parity/gates/bf/A-bf3-app.mjs [width=1280] [step regex]
import { box, dialog, go, open, overflow, pickFarm, show, toastAfter, wait } from '../bg5/lib.mjs';
import { launch } from '../bg5/lock.mjs';
import { WRAP, clearLog, logOf, setStubs } from '../ff/wrap.mjs';

const width = Number(process.argv[2] ?? 1280);
const only = process.argv[3] ? new RegExp(process.argv[3]) : null;
const clean = (text) => text.replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim();
const step = async (tag, fn) => {
  if (only && !only.test(tag)) return;
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n').slice(0, 3).join(' | '));
  }
};

async function writeNoParty(p) {
  await go(p, '/materials');
  await p.getByRole('button', { name: 'Tara', exact: true }).click();
  await wait(p, 1500);
  await p.getByRole('button', { name: 'Yeni tara qəbzi' }).click();
  const form = p.getByRole('dialog', { name: 'Tara qəbzi' });
  await form.getByRole('combobox', { name: 'Qəbz növü' }).selectOption('alis');
  await wait(p, 500);
  await form.getByRole('spinbutton', { name: /^Say/ }).fill('3');
  await form.getByRole('button', { name: 'Nisyə (veriləcək)' }).click();
  await form.getByRole('combobox', { name: /^Tapşırıq verən/ }).click();
  await form.getByRole('option', { name: 'Elşən Quliyev', exact: true }).click();
  await wait(p, 500);
  await form.getByRole('button', { name: 'Qəbzi yaz' }).click();
  const written = await toastAfter(p);
  show('W toast', written);
  await wait(p, 1200);
  return written.join(' ').match(/TA-\d+/)?.[0] ?? null;
}
const capexRow = (p, doc) =>
  p.getByRole('button', { name: `${doc} — ətraflı bax` }).first().locator('xpath=ancestor::tr | ancestor::li').first();
const kassa = async (p) => {
  await go(p, '/finance?tab=cash');
  await wait(p, 900);
  const button = p.getByRole('button', { name: /^Verəcək — kənar/ }).first();
  const text = (await button.count()) ? clean(await button.innerText()) : 'none';
  if (await button.count()) await button.click();
  await wait(p, 700);
  const main = clean(await p.locator('main').innerText());
  return { button: text, boxPak: main.match(/Box Pak MMC[^₼]*₼/g) ?? [], dash: main.match(/— Təchizatçı[^₼]*₼/g) ?? [] };
};
const openDetail = async (p, doc) => {
  await go(p, '/finance?tab=capex');
  await wait(p, 900);
  await p.getByRole('button', { name: `${doc} — ətraflı bax` }).first().click();
  await wait(p, 900);
  return dialog(p);
};
const dialogLines = (d) => d.evaluate((e) => e.innerText.split('\n').map((t) => t.trim()).filter(Boolean));
const picker = (d) => d.getByRole('combobox', { name: 'Təchizatçı' });
const saveBtn = (d) => d.getByRole('button', { name: 'Təchizatçını yaz' });
const API = 'http://localhost:3000';
let AUTH = '';
const catchAuth = (p) =>
  p.on('request', (r) => {
    const a = r.headers().authorization;
    if (a) AUTH = a;
  });
const fetchDetail = (p, id) =>
  p.evaluate(async ([eid, auth, api]) => {
    const r = await fetch(`${api}/v1/finance/events/${eid}?farmId=f1`, { headers: { authorization: auth } });
    const j = await r.json();
    return j.data ?? j;
  }, [id, AUTH, API]);

const browser = await launch();
try {
  await step('S Sahib: write, detail hints, edge set, save, second write, Kassa', async () => {
    const { page: p } = await open(browser, { email: 'sahib@shoomla.az', width, init: WRAP });
    catchAuth(p);
    show('K before', await kassa(p));
    const doc = await writeNoParty(p);
    show('W doc', doc);
    await go(p, '/finance?tab=capex');
    await wait(p, 900);
    show('R row', clean(await capexRow(p, doc).innerText()));
    const d = await openDetail(p, doc);
    show('D box', await box(d));
    show('D all lines', await dialogLines(d));
    show('D hints (p)', await d.locator('p').allInnerTexts());
    const save = saveBtn(d);
    show('D save disabled / cursor before pick', [await save.isDisabled(), await save.evaluate((b) => getComputedStyle(b).cursor)]);
    await save.click({ force: true });
    await wait(p, 300);
    show('D writes after click on disabled', await logOf(p, '^PATCH'));
    await picker(d).click();
    await picker(d).fill('zzz');
    await wait(p, 300);
    show('D options for zzz', await d.getByRole('option').allInnerTexts());
    show('D empty / add texts', clean(await d.locator('[role="listbox"]').first().innerText().catch(() => 'no listbox')));
    await picker(d).fill('');
    await picker(d).fill('box');
    await wait(p, 300);
    show('D options for box', await d.getByRole('option').allInnerTexts());
    await d.getByRole('option', { name: 'Box Pak MMC', exact: true }).click();
    await wait(p, 300);
    await save.hover();
    show('D save hover bg / cursor', await save.evaluate((b) => [getComputedStyle(b).backgroundColor, getComputedStyle(b).cursor]));
    // Kassa state of the event before the write: the event's date and the party's last payment.
    const detailBefore = await p.evaluate(() => window.__log.filter((l) => /GET \/v1\/finance\/events\/ev-/.test(l)).at(-1));
    show('D detail GET', detailBefore);
    await clearLog(p);
    await save.dblclick();
    show('D busy right after dblclick', [await save.isDisabled().catch(() => 'gone'), await save.getAttribute('aria-busy').catch(() => 'gone')]);
    show('D toast', await toastAfter(p));
    await wait(p, 900);
    const patches = await logOf(p, '^PATCH /v1/finance/events/.*/party');
    show('D writes', patches);
    show('D all lines after', await dialogLines(d));
    show('D picker after', await picker(d).count());
    show('D overflow', await overflow(p));
    // Second write with the new stamp: the backend's rule (T-11).
    const id = patches[0]?.match(/events\/([^/]+)\/party/)?.[1];
    const fresh = await fetchDetail(p, id);
    show('D fresh detail partyFix / partyName / state / remaining / updatedAt', [fresh.partyFix, fresh.partyName, fresh.state, fresh.remaining, fresh.updatedAt]);
    const second = await p.evaluate(async ([eid, upd, auth, api]) => {
      const r = await fetch(`${api}/v1/finance/events/${eid}/party`, {
        method: 'PATCH',
        headers: { 'content-type': 'application/json', authorization: auth },
        body: JSON.stringify({ farmId: 'f1', updatedAt: upd, partyId: 'pty-s-01' }),
      });
      return `${r.status} ${JSON.stringify(await r.json()).slice(0, 200)}`;
    }, [id, fresh.updatedAt, AUTH, API]);
    show('D second write answer', second);
    await p.keyboard.press('Escape');
    await wait(p, 700);
    show('R row after', clean(await capexRow(p, doc).innerText()));
    show('K after', await kassa(p));
    // Payments of Box Pak: was any paid on the event day?
    const pays = await p.evaluate(async ([auth, api]) => {
      const r = await fetch(`${api}/v1/finance/payments?farmId=f1&partyId=pty-s-03`, { headers: { authorization: auth } });
      return r.ok ? JSON.stringify(await r.json()).slice(0, 600) : String(r.status);
    }, [AUTH, API]);
    show('K Box Pak payments', pays);
    await p.context().close();
  });

  await step('P picker list, empty search, add, layout', async () => {
    const { page: p } = await open(browser, { email: 'sahib@shoomla.az', width, init: WRAP });
    const doc = await writeNoParty(p);
    const d = await openDetail(p, doc);
    show('P dialog box / overflow', [await box(d), await overflow(p)]);
    const block = d.locator('div', { hasText: /^TƏCHİZATÇI YAZ/ }).last();
    show('P block box', await box(block).catch(() => 'n/a'));
    show('P save box', await box(saveBtn(d)));
    await picker(d).click();
    await wait(p, 300);
    const popup = async () =>
      p.evaluate(() => [...document.querySelectorAll('[role="listbox"], [role="option"], [cmdk-item], [data-add]')].map((e) => `${e.getAttribute('role')}:${e.innerText.replace(/\s+/g, ' ').trim()}`).slice(0, 20));
    show('P open popup', await popup());
    show('P buttons in dialog', await d.locator('button:visible').allInnerTexts());
    await picker(d).fill('zzz');
    await wait(p, 400);
    show('P zzz popup', await popup());
    show('P zzz dialog text tail', (await dialogLines(d)).slice(17, 24));
    const add = p.getByRole('option', { name: /Yeni təchizatçı/ }).or(p.getByRole('button', { name: /Yeni təchizatçı/ })).first();
    show('P add count', await add.count());
    if (await add.count()) {
      await add.click();
      await wait(p, 700);
      show('P add dialog', (await dialog(p).innerText()).split('\n').slice(0, 6));
    }
    await p.context().close();
  });

  await step('E Escape / outside click while picking', async () => {
    const { page: p } = await open(browser, { email: 'sahib@shoomla.az', width, init: WRAP });
    const doc = await writeNoParty(p);
    let d = await openDetail(p, doc);
    await picker(d).click();
    await d.getByRole('option', { name: 'Box Pak MMC', exact: true }).click();
    await p.keyboard.press('Escape');
    await wait(p, 300);
    show('E dialogs after 1st Escape', await p.locator('[role="dialog"]').count());
    await p.keyboard.press('Escape');
    await wait(p, 600);
    show('E dialogs after 2nd Escape', await p.locator('[role="dialog"]').count());
    d = await openDetail(p, doc);
    await picker(d).click();
    await d.getByRole('option', { name: 'Box Pak MMC', exact: true }).click();
    await p.mouse.click(5, 450);
    await wait(p, 600);
    show('E dialogs after outside click', await p.locator('[role="dialog"]').count());
    show('E writes', await logOf(p, '^PATCH'));
    await p.context().close();
  });

  await step('F failed requests 500 / 409 / 423 / 422 fk', async () => {
    const { page: p } = await open(browser, { email: 'sahib@shoomla.az', width, init: WRAP });
    const doc = await writeNoParty(p);
    for (const [status, body] of [
      [500, { error: { code: 'INTERNAL', message: 'x' } }],
      [409, { error: { code: 'STALE_UPDATE', message: 'x' } }],
      [423, { error: { code: 'LOCKED', message: 'x', rule: 'R-52', details: { farmId: 'f1', lockDate: '2026-12-31', field: 'businessDate', date: '2026-12-02' } } }],
      [422, { error: { code: 'VALIDATION', message: 'x', rule: '3.10.5-fk', details: { field: 'partyId' } } }],
    ]) {
      const d = await openDetail(p, doc);
      await setStubs(p, [{ method: 'PATCH', re: '/party$', status, body }]);
      await picker(d).click();
      await d.getByRole('option', { name: 'Box Pak MMC', exact: true }).click();
      await clearLog(p);
      for (let i = 0; i < 40 && (await p.evaluate(() => (document.querySelector('[data-toaster]')?.innerText ?? '').trim().length)); i += 1) await wait(p, 250);
      await saveBtn(d).click();
      show(`F ${status} toast`, await toastAfter(p));
      await wait(p, 600);
      show(`F ${status} dialog alerts / save enabled / picker value`, [
        await d.locator('[role="alert"], p.text-danger').allInnerTexts().catch(() => []),
        await saveBtn(d).isEnabled().catch(() => 'gone'),
        await picker(d).inputValue().catch(() => 'gone'),
      ]);
      show(`F ${status} reads after`, await logOf(p, '^GET /v1/finance/events/'));
      await setStubs(p, []);
      await p.keyboard.press('Escape');
      await wait(p, 300);
      await p.keyboard.press('Escape');
      await wait(p, 500);
    }
    await p.context().close();
  });

  await step('M roles in the same page (log out, sign in)', async () => {
    const { page: p } = await open(browser, { email: 'sahib@shoomla.az', width, init: WRAP });
    const doc = await writeNoParty(p);
    for (const email of ['muhasib@shoomla.az', 'baxis@shoomla.az', 'menecer@shoomla.az']) {
      const out = p.getByRole('button', { name: /Çıxış/ }).first();
      if (!(await out.isVisible().catch(() => false))) {
        await p.getByRole('button', { name: /hesab|profil|menyu|Menyu|İstifadəçi/i }).first().click().catch(() => {});
        await wait(p, 400);
      }
      await p.getByRole('button', { name: /Çıxış/ }).first().click();
      await p.getByRole('menuitem', { name: /Çıxış/ }).first().click().catch(() => {});
      await wait(p, 900);
      await p.getByLabel('E-poçt').fill(email);
      await p.getByLabel('Parol').fill('demo1234');
      await p.getByRole('button', { name: 'Daxil ol' }).click();
      await p.waitForLoadState('networkidle');
      await wait(p, 900);
      const d = await openDetail(p, doc).catch(() => null);
      const has = d ? await p.getByRole('button', { name: `${doc} — ətraflı bax` }).count() : 0;
      show(`M ${email} row / dialog lines`, [has, d ? await dialogLines(d).catch(() => 'no dialog') : 'no detail']);
      show(`M ${email} picker`, d ? await picker(d).count() : 'n/a');
      await p.keyboard.press('Escape');
      await wait(p, 400);
    }
    await p.context().close();
  });

  await step('A «Bütün bağlar»', async () => {
    const { page: p } = await open(browser, { email: 'sahib@shoomla.az', width, init: WRAP });
    const doc = await writeNoParty(p);
    await pickFarm(p, 'Bütün bağlar');
    const d = await openDetail(p, doc);
    show('A all lines', await dialogLines(d));
    show('A picker', await picker(d).count());
    await p.context().close();
  });

  await step('X archived orchard (decision 6a)', async () => {
    const { page: p } = await open(browser, { email: 'sahib@shoomla.az', width, init: WRAP });
    const doc = await writeNoParty(p);
    await p.evaluate(async () => {
      const urls = performance.getEntriesByType('resource').map((e) => e.name).filter((n) => n.includes('/src/mocks/fixtures.ts'));
      const mod = await import(urls.at(-1) ?? '/src/mocks/fixtures.ts');
      mod.FARMS.find((farm) => farm.id === 'f1').status = 'ARCHIVED';
    });
    await pickFarm(p, 'Şamaxı');
    await pickFarm(p, 'Quba');
    await wait(p, 800);
    const d = await openDetail(p, doc);
    show('X archived notice', await p.evaluate(() => [...document.querySelectorAll('body *')].filter((e) => e.children.length === 0 && /arxivdədir/.test(e.textContent)).map((e) => e.textContent.trim().slice(0, 120))));
    show('X all lines', await dialogLines(d));
    show('X picker', await picker(d).count());
    if (await picker(d).count()) {
      await picker(d).click();
      await d.getByRole('option', { name: 'Box Pak MMC', exact: true }).click();
      await clearLog(p);
      await saveBtn(d).click();
      show('X toast', await toastAfter(p));
      await wait(p, 800);
      show('X writes', await logOf(p, '^PATCH'));
      show('X lines after', await dialogLines(d));
      await p.keyboard.press('Escape');
      await wait(p, 500);
      show('X row after', clean(await capexRow(p, doc).innerText()));
    }
    await p.context().close();
  });
} finally {
  await browser.close();
}
