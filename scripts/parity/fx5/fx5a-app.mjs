// Group FX5 slice FX5a: the builder's own live run on the app (http://localhost:5173, MSW mock) of the behaviour table
// in docs/inventory/drafts/fx5a-error-mappings.md. The prototype has neither rule (inventory «Prototype»), so there is
// no prototype side. The states are reached in the page's own mock: the task type is created through the form, its
// completed water line and the organisation's mail count are set through the page's mock modules (the same Vite module
// instances the MSW handlers use); every refusal is the mock's own answer. Nothing here edits a repo file.
// Usage: node scripts/parity/fx5/fx5a-app.mjs [width] [step regex]
import { dialog, go, open, overflow, show, toastAfter, toasts, tr, wait } from '../gates/bg5/lib.mjs';
import { launch } from '../gates/bg5/lock.mjs';
import { WRAP, clearLog, logOf } from '../gates/ff/wrap.mjs';

const width = Number(process.argv[2] ?? 1280);
const only = process.argv[3] ? new RegExp(process.argv[3]) : null;
const browser = await launch();
const step = async (tag, fn) => {
  if (only && !only.test(tag)) return;
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
  }
};
const page = async (path) => {
  const { page: p, log } = await open(browser, { email: 'sahib@shoomla.az', width, init: WRAP });
  await go(p, path);
  await wait(p, 700);
  // The app's own instance of a mock module: the URL it loaded (Vite adds `?t=`; another URL is another instance).
  await p.evaluate(() => {
    window.__mock = (name) => {
      const url = performance
        .getEntriesByType('resource')
        .map((entry) => entry.name)
        .find((item) => new URL(item).pathname === `/src/mocks/${name}.ts`);
      return import(/* @vite-ignore */ url);
    };
  });
  return { p, log };
};
const fieldError = (d, label) =>
  d.getByLabel(new RegExp(`^${label}`)).evaluate((el) => document.getElementById(`${el.id}-error`)?.textContent ?? null);
const groupLabel = tr('registry.catalog.tasks.form.group');
const groupOf = (key) => tr(`registry.catalog.tasks.group.${key}`);

/** A WATER task type through the form, then one COMPLETED line of it with water hours in the page's mock. */
async function waterTypeWithFacts(p, name) {
  await p.getByRole('button', { name: tr('registry.catalog.primary.tasks') }).click();
  await wait(p, 500);
  const d = dialog(p);
  await d.getByLabel(/^Ad/).fill(name);
  await d.getByLabel(new RegExp(`^${groupLabel}`)).selectOption({ label: groupOf('WATER') });
  await d.getByRole('button', { name: tr('common.actions.add') }).click();
  await wait(p, 900);
  return p.evaluate(async (typed) => {
    const { db } = await window.__mock('db');
    const { TASK_TYPES } = await window.__mock('fieldWork');
    const type = TASK_TYPES.find((item) => item.farmId === 'f1' && item.name === typed);
    const base = db.workEntries.find((entry) => entry.farmId === 'f1' && entry.status === 'COMPLETED');
    db.workEntries.push({ ...base, id: 'we-fx5a-live', taskTypeId: type.id, status: 'COMPLETED', water: { lakeId: null, hoursMilli: 2500 } });
    return `${type.id} ${type.group}`;
  }, name);
}

/** `count` account mails of the Sahib's organisation in the last minute, set in the page's mock. */
const mailsSent = (p, count) =>
  p.evaluate(async (n) => {
    const { db } = await window.__mock('db');
    const { USERS } = await window.__mock('fixtures');
    const { metaOf } = await window.__mock('users');
    const orgId = metaOf(USERS.find((user) => user.email === 'sahib@shoomla.az').id).orgId;
    db.ownerMails.set(orgId, Array.from({ length: n }, () => Date.now() - 60000));
    return `${orgId}:${db.ownerMails.get(orgId).length}`;
  }, count);
const mailCount = (p) =>
  p.evaluate(async () => {
    const { db } = await window.__mock('db');
    return [...db.ownerMails.values()].map((list) => list.length);
  });

const openEditUser = async (p, name) => {
  await p.getByRole('button', { name: `Redaktə et: ${name}` }).click();
  await wait(p, 600);
  return dialog(p);
};
const closeDialog = async (p) => {
  await p.keyboard.press('Escape');
  await wait(p, 400);
};

try {
  await step('T task type water facts (A-1 A-2 A-3 A-8)', async () => {
    const { p, log } = await page('/registry/tasks');
    show('T setup', await waterTypeWithFacts(p, 'FX5a su növü'));
    // The create's own toast goes first, so the toasts below are the edit's.
    await wait(p, 4500);
    await clearLog(p);
    await p.getByRole('button', { name: `${tr('common.actions.edit')}: FX5a su növü` }).click();
    await wait(p, 600);
    const d = dialog(p);
    for (const target of ['GENERAL', 'CHEMICAL']) {
      await d.getByLabel(new RegExp(`^${groupLabel}`)).selectOption({ label: groupOf(target) });
      await d.getByRole('button', { name: tr('common.actions.save') }).dblclick();
      await wait(p, 900);
      show(`T ${target} group error`, await fieldError(d, groupLabel));
      show(`T ${target} toasts`, await toasts(p));
      show(`T ${target} dialogs`, await p.locator('[role="dialog"]').count());
      show(`T ${target} save enabled`, await d.getByRole('button', { name: tr('common.actions.save') }).isEnabled());
    }
    show('T patches (2 double clicks)', (await logOf(p, '^PATCH /v1/task-types/')).length);
    show('T /v1>=400', log.bad);
    show('T overflow', await overflow(p));
    const errorBox = await d.getByLabel(new RegExp(`^${groupLabel}`)).evaluate((el) => {
      const r = document.getElementById(`${el.id}-error`)?.getBoundingClientRect();
      const box = el.closest('[role="dialog"]').getBoundingClientRect();
      return r ? `error ${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)} in dialog x ${Math.round(box.x)}..${Math.round(box.right)}` : null;
    });
    show('T error box', errorBox);
    // A-3: «Suvarma» again clears the error; the save goes through.
    await d.getByLabel(new RegExp(`^${groupLabel}`)).selectOption({ label: groupOf('WATER') });
    show('T A-3 error after change', await fieldError(d, groupLabel));
    await d.getByRole('button', { name: tr('common.actions.save') }).click();
    show('T A-3 toast', await toastAfter(p));
    await wait(p, 600);
    show('T A-3 dialogs', await p.locator('[role="dialog"]').count());
    show('T console errors', log.errors);
    await p.context().close();
  });

  await step('U users mail limit (A-9 A-10 A-11 A-13)', async () => {
    const { p, log } = await page('/registry/users');
    show('U set 100', await mailsSent(p, 100));
    await p.getByRole('button', { name: 'Yeni istifadəçi' }).click();
    await wait(p, 500);
    const d = dialog(p);
    await d.getByLabel(/^Ad Soyad/).fill('Leyla Canlı');
    await d.getByLabel(/^E-poçt/).fill('leyla.canli@shoomla.az');
    await d.getByRole('checkbox', { name: 'Quba Bağı' }).click();
    await d.getByLabel(/^Quba Bağı — rol/).selectOption('ACCOUNTANT');
    await d.getByRole('button', { name: 'Əlavə et' }).dblclick();
    show('U A-9 toast', await toastAfter(p));
    await wait(p, 400);
    show('U A-9 dialogs', await p.locator('[role="dialog"]').count());
    show('U A-9 email kept', await d.getByLabel(/^E-poçt/).inputValue());
    show('U A-9 posts', (await logOf(p, '^POST /v1/users ')).length);
    show('U A-9 overflow', await overflow(p));
    await closeDialog(p);
    show('U A-9 listed', await p.getByText('Leyla Canlı').count());
    await wait(p, 4500);

    let e = await openEditUser(p, 'Tural Quliyev');
    await e.getByRole('button', { name: 'Reset linki göndər' }).click();
    show('U A-10 toast', await toastAfter(p));
    await closeDialog(p);
    await wait(p, 4500);

    e = await openEditUser(p, 'Aysel Quliyeva');
    await e.getByRole('button', { name: 'Dəvəti yenidən göndər' }).click();
    show('U A-11 toast', await toastAfter(p));
    await closeDialog(p);
    await wait(p, 4500);

    // A-13: at 99 the mail goes and counts the 100th; the next one is refused.
    show('U set 99', await mailsSent(p, 99));
    e = await openEditUser(p, 'Tural Quliyev');
    await e.getByRole('button', { name: 'Reset linki göndər' }).click();
    show('U A-13 first toast', await toastAfter(p));
    show('U A-13 count', await mailCount(p));
    await wait(p, 4500);
    await e.getByRole('button', { name: 'Reset linki göndər' }).click();
    show('U A-13 second toast', await toastAfter(p));
    show('U /v1>=400', log.bad);
    show('U console errors', log.errors);
    await p.context().close();
  });
} finally {
  await browser.close();
}
