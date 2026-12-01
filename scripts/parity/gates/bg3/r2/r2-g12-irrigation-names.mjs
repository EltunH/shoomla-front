// Gate BG3 round 2, G-12 (fix 1477a35f, row B-36 of docs/inventory/drafts/irrigation-ir.md; AN-325): the irrigation
// journal and the «Suvarma yaz» same-day lines name the responsible person and a work row's task type from the live
// lists first, from the row's stored name after a delete. Prototype stores `resp` / `type` as text (P:10383-10397).
// A (Sahib, Quba): journal before; emp-f1-1 renamed (the list name wins); emp-f1-1 deleted (the written name); the f1
// «Suvarma» task type made a user type in the page's mock and deleted (Sİ-017 keeps «Suvarma»); same-day lines of
// f1k4 19.10.2026 (log) and f1k2 18.10.2026 (work).
// B (roles): Menecer writes a log through the app API (responsible = himself); Menecer, Operator, Aqronom, Baxış read
// the journal (the Sahib's logs name him, was «—»); the Sahib reads the Menecer's log by name.
// Usage: node scripts/parity/gates/bg3/r2/r2-g12-irrigation-names.mjs <width> > scripts/parity/gates/bg3/r2/out/r2-g12-<width>.txt
import { api, go, launch, lines, open, overflow, relogin, show, wait } from './lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await launch();
const journal = async (page) => {
  await go(page, '/irrigation');
  const tab = page.getByRole('tab', { name: 'Jurnal' });
  if (await tab.count()) await tab.click();
  await wait(page, 1200);
  return lines(await page.locator('main').innerText()).filter((t) => /məsul:/.test(t)).slice(0, 8);
};
const step = async (tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
  }
};

try {
  // Every API change happens before the journal's first read in its page, so no cached list hides the result.
  const renameEmployee = async (page, log, name) => {
    const staff = await api(page, log.auth, 'GET', '/employees?farmId=f1&limit=100');
    const row = staff.json?.data?.find((item) => item.id === 'emp-f1-1');
    const renamed = await api(page, log.auth, 'PATCH', '/employees/emp-f1-1', { farmId: 'f1', updatedAt: row?.updatedAt, name });
    return [row ? `${row.name} ${row.surname ?? ''}`.trim() : null, renamed.status];
  };
  const renameTask = async (page, log, name) => {
    const taskId = await page.evaluate(async () => {
      const url = performance.getEntriesByType('resource').map((e) => e.name).filter((n) => n.includes('/src/mocks/fieldWork.ts')).at(-1);
      const mod = await import(url ? new URL(url).pathname + new URL(url).search : '/src/mocks/fieldWork.ts');
      const type = mod.TASK_TYPES.find((item) => item.farmId === 'f1' && item.name === 'Suvarma' && !item.deletedAt);
      if (!type) return null;
      type.systemKey = null; // a base type is never renamed or deleted (R-33): made a user type in the page's mock
      return type.id;
    });
    const list = await api(page, log.auth, 'GET', '/task-types?farmId=f1&limit=100');
    const row = list.json?.data?.find((item) => item.id === taskId);
    const renamed = await api(page, log.auth, 'PATCH', `/task-types/${taskId}`, { farmId: 'f1', updatedAt: row?.updatedAt, name });
    return [taskId, renamed.status];
  };

  await step('A1 rename only (the live list wins)', async () => {
    const { page, log } = await open(browser, '/', width);
    show('A1 emp-f1-1 before / PATCH', await renameEmployee(page, log, 'Elşənr2'));
    show('A1 «Suvarma» task type id / PATCH', await renameTask(page, log, 'Suvarma r2'));
    show('A1 journal', await journal(page));
    show('A1 /v1 >= 400', log.bad);
    await page.context().close();
  });

  await step('A', async () => {
    const { page, log } = await open(browser, '/', width);
    show('A emp-f1-1 before / PATCH «Elşənr2»', await renameEmployee(page, log, 'Elşənr2'));
    const removed = await api(page, log.auth, 'DELETE', '/employees/emp-f1-1?farmId=f1');
    show('A DELETE emp-f1-1', removed.status);
    const [taskId, taskRenamed] = await renameTask(page, log, 'Suvarma r2');
    const typeGone = taskId ? await api(page, log.auth, 'DELETE', `/task-types/${taskId}?farmId=f1`) : { status: 'no task' };
    show('A «Suvarma» task type renamed «Suvarma r2», then deleted', [taskId, taskRenamed, typeGone.status]);
    const raw = await api(page, log.auth, 'GET', '/irrigation/journal?farmId=f1&page=1&limit=50');
    show('A journal rows wire (names)', (raw.json?.data ?? []).map((r) => `${r.source} ${r.docNo ?? ''} ${r.day} resp=${r.responsibleName ?? null} task=${r.taskTypeName ?? null}`).slice(0, 8));
    show('A journal after rename + delete (expect the written names)', await journal(page));
    await page.getByRole('button', { name: 'Suvarma yaz' }).first().click();
    const dialog = page.getByRole('dialog');
    await dialog.waitFor();
    for (const [parcel, day] of [['f1k4', '2026-10-19'], ['f1k2', '2026-10-18'], ['f1k3', '2026-11-20']]) {
      await dialog.locator('select').first().selectOption(parcel);
      await dialog.locator('input[type=date]').fill(day);
      await wait(page, 700);
      show(`A same-day ${parcel} ${day}`, lines(await dialog.innerText()).filter((t) => /Bu gün bu/.test(t)));
    }
    show('A overflow', await overflow(page));
    await page.keyboard.press('Escape');
    show('A /v1 >= 400', log.bad);
    show('A console', log.errors);
    await page.context().close();
  });

  await step('B', async () => {
    const { page, log } = await open(browser, '/irrigation', width, 'menecer@shoomla.az');
    const written = await api(page, log.auth, 'POST', '/irrigation/logs', { clientUuid: crypto.randomUUID(), farmId: 'f1', parcelId: 'f1k1', irrigatedOn: '2026-11-25', hoursMilli: 1500, note: 'r2 menecer' });
    show('B Menecer POST log (responsible = self)', [written.status, written.json?.data?.responsibleName ?? null]);
    for (const email of ['menecer@shoomla.az', 'operator@shoomla.az', 'aqronom@shoomla.az', 'baxis@shoomla.az', 'sahib@shoomla.az']) {
      if (email !== 'menecer@shoomla.az') await relogin(page, width, email);
      show(`B ${email} journal`, await journal(page));
      show(`B ${email} overflow`, await overflow(page));
    }
    show('B /v1 >= 400', log.bad);
    show('B console', log.errors);
    await page.context().close();
  });
} finally {
  await browser.close();
}
