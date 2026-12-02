// Gate FF round 1 (docs/inventory/drafts/ff-frontend-fixes.md): the visible rows of the slice, live on the app
// (http://localhost:5173, MSW mock), each in a fresh context. Nothing here edits a repo file.
// Usage: node scripts/parity/gates/ff/ff-gate.mjs [width] > <scratchpad>/ff-gate-<width>.txt (then copy into out/)
import { dialog, go, open, overflow, show, toastAfter, wait } from '../bg5/lib.mjs';
import { launch } from '../bg5/lock.mjs';
import { WRAP, clearLog, logOf, setStubs } from './wrap.mjs';

const width = Number(process.argv[2] ?? 1280);
const only = process.argv[3] ? new RegExp(process.argv[3]) : null;
const browser = await launch();
const clean = (text) => text.replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim();
const step = async (tag, fn) => {
  if (only && !only.test(tag)) return;
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
  }
};
const english = async (p) => {
  await p.evaluate(() =>
    localStorage.setItem('shoomla.language', JSON.stringify({ state: { language: 'en' }, version: 1 })),
  );
  await p.reload();
  await p.waitForLoadState('networkidle');
  await wait(p, 800);
};
const page = async (email) => (await open(browser, { email, width, init: WRAP })).page;
const journal = async (p) => {
  await go(p, '/field-work');
  const clear = p.getByRole('button', { name: /^(Təmizlə|Clear)$/ });
  if (await clear.count()) await clear.first().click();
  await p.getByText('Sİ-001').first().waitFor();
};
const rowOf = (p, text) => p.locator('tr:visible, li:visible', { hasText: text }).first();

try {
  // FF-1a / FF-1b: the Operator's plan drawer, the wage footer and the split note with a second kvartal.
  await step('FF-1 operator', async () => {
    const p = await page('operator@shoomla.az');
    await journal(p);
    await p.getByRole('button', { name: 'Yeni iş qeydi' }).first().click();
    const d = dialog(p);
    await d.getByText(/Günəmuzd haqqı · \d+ nəfər/).waitFor();
    await wait(p, 1200);
    show('FF-1a footer', clean(await d.getByText(/Günəmuzd haqqı · \d+ nəfər/).locator('..').innerText()));
    const add = d.getByRole('button', { name: /kvartal əlavə|Kvartal əlavə|\+ .*kvartal/i });
    show('FF-1b add buttons', await add.count());
    if (await add.count()) {
      await add.first().click();
      await wait(p, 500);
      // The new line's kvartal: the first select still empty that offers f1k2.
      const selects = await d.locator('select').all();
      for (const select of selects) {
        const values = await select.locator('option').evaluateAll((els) => els.map((el) => el.value));
        if ((await select.inputValue()) === '' && values.includes('f1k2')) {
          await select.selectOption('f1k2');
          break;
        }
      }
      await wait(p, 1500);
      const note = d.getByText(/kvartal üzrə|hər kvartal|bölünür/).first();
      show('FF-1b note', (await note.count()) ? clean(await note.innerText()) : 'no split note');
      show('FF-1b footer', clean(await d.getByText(/Günəmuzd haqqı · \d+ nəfər/).locator('..').innerText()));
    }
    show('FF-1 preview bodies', (await logOf(p, 'POST /v1/work-entries/preview')).slice(-1));
    show('FF-1 overflow', await overflow(p));
    await p.context().close();
  });

  // FF-1 Agronomist: may he open the plan drawer at all (PLANNERS)?
  await step('FF-1 agronomist', async () => {
    const p = await page('aqronom@shoomla.az');
    await journal(p);
    show('FF-1 agronomist «Yeni iş qeydi» buttons', await p.getByRole('button', { name: 'Yeni iş qeydi' }).count());
    await p.context().close();
  });

  // FF-2: «İcarə şərtləri» of f1k2 per role; whether the schedule was asked.
  for (const email of ['sahib@shoomla.az', 'muhasib@shoomla.az', 'aqronom@shoomla.az']) {
    await step(`FF-2 ${email}`, async () => {
      const p = await page(email);
      await go(p, '/orchards/f1k2');
      await p.waitForLoadState('networkidle');
      await wait(p, 1500);
      const terms = p.getByText(/İcarə şərtləri/).first();
      const cell = (await terms.count()) ? clean(await terms.locator('xpath=..').innerText()) : 'no «İcarə şərtləri»';
      show(`FF-2 ${email} terms`, cell);
      show(`FF-2 ${email} schedule calls`, await logOf(p, 'lease-schedule'));
      await p.context().close();
    });
  }

  // FF-4a: the crew text, az and en (Sİ-010: two categories, Sİ-001 first line).
  await step('FF-4a crew', async () => {
    const p = await page('sahib@shoomla.az');
    await journal(p);
    show('FF-4a az Sİ-010', clean(await rowOf(p, 'Sİ-010').innerText()));
    await english(p);
    await journal(p);
    show('FF-4a en Sİ-010', clean(await rowOf(p, 'Sİ-010').innerText()));
    show('FF-4a overflow', await overflow(p));
    await p.context().close();
  });

  // FF-3 (FF-X-3): a work-entry list read without its money keys parses; the journal shows «—», no error state.
  await step('FF-3 absent money', async () => {
    const p = await page('sahib@shoomla.az');
    await setStubs(p, [
      {
        method: 'GET',
        re: '/v1/work-entries\\?',
        patch: `for (const e of json.data ?? []) { delete e.wageShare; delete e.wageTotal; for (const c of e.crew ?? []) { delete c.rate; delete c.total; } } return json;`,
      },
    ]);
    await journal(p);
    show('FF-3 Sİ-010 row', clean(await rowOf(p, 'Sİ-010').innerText()));
    show('FF-3 error states', await p.getByText(/Xəta baş verdi|yüklənmədi/).count());
    await p.context().close();
  });

  // FF-b4: a system sort written with its stored English name on the land list (table / phone card), az and en.
  await step('FF-b4 sorts', async () => {
    const p = await page('sahib@shoomla.az');
    await setStubs(p, [
      {
        method: 'GET',
        re: '/v1/parcels\\?',
        patch: `const rows = json.data ?? []; const r = rows.find((x) => x.id === 'f1k1') ?? rows[0]; if (r) { r.liveVarieties = ['Conference', 'Mənim sortum']; r.liveVarietySystemKeys = ['CONFERENCE', null]; } return json;`,
      },
    ]);
    await go(p, '/orchards');
    await p.waitForLoadState('networkidle');
    await wait(p, 1000);
    show('FF-b4 az Konfrans hits', await p.getByText(/Konfrans, Mənim sortum/).count());
    show('FF-b4 az Conference hits', await p.getByText(/Conference/).count());
    // The stubs are kept in localStorage over the language reload.
    await english(p);
    await go(p, '/orchards');
    await p.waitForLoadState('networkidle');
    await wait(p, 1000);
    show('FF-b4 en text', (await p.getByText(/Mənim sortum/).allInnerTexts()).map(clean));
    show('FF-b4 overflow', await overflow(p));
    await p.context().close();
  });

  // FF-b5: the staff and the day-labour balances, as the prototype prints the ledger (P:9862, P:9899).
  await step('FF-b5 balances', async () => {
    const p = await page('sahib@shoomla.az');
    for (const path of ['/registry/staff', '/registry/workers']) {
      await go(p, path);
      await p.waitForLoadState('networkidle');
      await wait(p, 800);
      const table = p.locator('table:visible, ul:visible').first();
      const names = (await table.locator('tr button, li button').allInnerTexts()).map(clean).filter((n) => n.length > 2);
      for (const name of [...new Set(names)].slice(0, 8)) {
        const opener = p.getByRole('button', { name, exact: true }).first();
        if (!(await opener.count())) continue;
        await opener.click();
        const d = dialog(p);
        try {
          await d.getByText('Balans').first().waitFor({ timeout: 3000 });
          show(`FF-b5 ${path} ${name}`, clean(await d.getByText('Balans').first().locator('xpath=..').innerText()));
        } catch {
          show(`FF-b5 ${path} ${name}`, 'no Balans line');
        }
        await p.keyboard.press('Escape');
        await wait(p, 300);
      }
    }
    await p.context().close();
  });

  // FF-c1: the kvartal archive reason stops at 200.
  await step('FF-c1', async () => {
    const p = await page('sahib@shoomla.az');
    await go(p, '/orchards/f1k2');
    await p.waitForLoadState('networkidle');
    await p.getByRole('button', { name: /^Sil$|Kvartalı sil|Arxivə/ }).first().click();
    const field = dialog(p).getByRole('textbox');
    await field.fill('a'.repeat(250));
    show('FF-c1 maxlength / length', [await field.getAttribute('maxlength'), (await field.inputValue()).length]);
    await p.context().close();
  });

  // FF-e4: the receipt note and the count reason stop at 200.
  await step('FF-e4', async () => {
    const p = await page('sahib@shoomla.az');
    await go(p, '/materials');
    await p.getByRole('button', { name: 'Tara', exact: true }).first().click();
    await p.getByRole('button', { name: 'Yeni tara qəbzi' }).first().click();
    const note = dialog(p).getByRole('textbox', { name: /^Qeyd/ });
    await note.fill('b'.repeat(250));
    show('FF-e4 receipt note', [await note.getAttribute('maxlength'), (await note.inputValue()).length]);
    await p.keyboard.press('Escape');
    await wait(p, 400);
    const count = p.getByRole('button', { name: /Sayım/ }).first();
    if (await count.count()) {
      await count.click();
      const reason = dialog(p).getByRole('textbox', { name: /səbəb/i });
      if (await reason.count()) {
        await reason.first().fill('c'.repeat(250));
        show('FF-e4 count reason', [await reason.first().getAttribute('maxlength'), (await reason.first().inputValue()).length]);
      } else show('FF-e4 count reason', 'field not shown before a difference');
    }
    show('FF-e4 overflow', await overflow(p));
    await p.context().close();
  });

  // FF-e7: a clean opening-stock file names the matched catalogue materials, az and en.
  await step('FF-e7', async () => {
    const p = await page('sahib@shoomla.az');
    for (const lang of ['az', 'en']) {
      if (lang === 'en') await english(p);
      await go(p, '/materials');
      await p.getByRole('button', { name: /^(İmport|Import)$/ }).first().click();
      const d = dialog(p);
      await d.getByRole('textbox').first().fill('Material;Miqdar;Qiymət (₼/vahid);Qeyd\nparsinka (STOLBA);10;7\nTOPAZ 100 ec;1,5;2,25');
      await wait(p, 2500);
      const list = d.getByRole('list').last();
      show(`FF-e7 ${lang} rows`, (await list.getByRole('listitem').allInnerTexts()).map(clean));
      show(`FF-e7 ${lang} dry-run body`, (await logOf(p, 'opening-stock')).slice(-1).map((c) => c.slice(0, 120)));
      await p.keyboard.press('Escape');
      await wait(p, 400);
    }
    await p.context().close();
  });

  // FF-g5: the lot remainder row of a closed LT-001 (× or not) and its detail «Mənbə».
  await step('FF-g5', async () => {
    const p = await page('sahib@shoomla.az');
    await go(p, '/finance?tab=storage-lots');
    await p.getByRole('button', { name: /LT-001/ }).first().click();
    await dialog(p).getByRole('button', { name: 'Yekunlaşdır' }).first().click();
    await dialog(p).getByRole('button', { name: 'Yekunlaşdır' }).last().click();
    await wait(p, 1200);
    await p.keyboard.press('Escape');
    await go(p, '/finance?tab=write-offs');
    const line = p.getByText(/^Lot qalığı — LT-001/).first();
    await line.waitFor({ timeout: 8000 });
    const buttons = await p.getByRole('button', { name: /Lot qalığı — LT-001/ }).evaluateAll((els) =>
      els.map((el) => el.getAttribute('aria-label')),
    );
    show('FF-g5 buttons naming the row', buttons);
    const manual = p.getByRole('button', { name: /— sil|silin|ləğv/i });
    show('FF-g5 × buttons on the page (any row)', await manual.count());
    await p.getByRole('button', { name: /Lot qalığı — LT-001.*ətraflı/ }).first().click();
    const d = dialog(p);
    await d.getByText('Mənbə').first().waitFor();
    show('FF-g5 Mənbə', clean(await d.getByText('Mənbə').first().locator('xpath=..').innerText()));
    show('FF-g5 overflow', await overflow(p));
    await p.context().close();
  });

  // Q622: the «İşçi» select; an untouched edit of a linked user, what the PATCH carries.
  await step('Q622', async () => {
    const p = await page('sahib@shoomla.az');
    await go(p, '/registry/users');
    await p.waitForLoadState('networkidle');
    await p.getByRole('button', { name: 'Yeni istifadəçi' }).first().click();
    let d = dialog(p);
    await wait(p, 800);
    show('Q622 new options', (await d.getByLabel(/^İşçi/).locator('option').allInnerTexts()).map(clean));
    await p.keyboard.press('Escape');
    await wait(p, 400);
    const row = p.locator('tr:visible, li:visible', { hasText: 'Elşən Quliyev' }).first();
    await row.getByRole('button', { name: /Redaktə/ }).first().click();
    d = dialog(p);
    await wait(p, 800);
    show('Q622 edit value', await d.getByLabel(/^İşçi/).inputValue());
    await clearLog(p);
    await d.getByRole('button', { name: /Yadda saxla/ }).click();
    await wait(p, 1200);
    show('Q622 untouched PATCH', await logOf(p, 'PATCH /v1/users/'));
    show('Q622 overflow', await overflow(p));
    await p.context().close();
  });

  // Q628 / Q630: a sale void the backend refuses (409 STOCK_INSUFFICIENT field taraLines): what the user reads.
  await step('Q628 refusal', async () => {
    const p = await page('sahib@shoomla.az');
    await go(p, '/finance?tab=income');
    await p.waitForLoadState('networkidle');
    await wait(p, 800);
    await setStubs(p, [
      {
        method: 'POST',
        re: '/v1/finance/events/[^/]+/cancel',
        status: 409,
        body: { error: { code: 'STOCK_INSUFFICIENT', message: 'The sale tara has moved since', requestId: 'stub', details: { field: 'taraLines' } } },
      },
    ]);
    const first = p.getByRole('button', { name: /^GS-\d+ — ləğv et$/ }).first();
    show('Q628 void button', await first.getAttribute('aria-label'));
    await first.click();
    const d = dialog(p);
    await d.getByRole('textbox').first().fill('səhv satış');
    await d.getByRole('button', { name: /Ləğv et|Təsdiq/ }).last().click();
    show('Q628 toast', await toastAfter(p));
    show('Q628 dialog after', clean(await dialog(p).innerText()).slice(0, 160));
    await p.context().close();
  });
} finally {
  await browser.close();
}
