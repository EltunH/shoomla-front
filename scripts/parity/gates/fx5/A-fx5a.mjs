// Gate FX5 round 1, checker A: own live run of FX5a (task-type WATER facts 422, user mail limit 429) on the app
// (http://localhost:5173, MSW mock). States are set in the page's own mock modules (the `?t=` URL from performance);
// failures other than the mapped ones are stubbed through the fetch wrapper. Nothing here edits a repo file.
// Usage: timeout 280 node scripts/parity/gates/fx5/A-fx5a.mjs [width] [step regex] > <scratch>/A-fx5a-<width>.txt
import { dialog, go, open, overflow, show, toastAfter, toasts, tr, wait } from '../bg5/lib.mjs';
import { launch } from '../bg5/lock.mjs';
import { WRAP, clearLog, logOf, setStubs } from '../ff/wrap.mjs';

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
const page = async (path, email = 'sahib@shoomla.az') => {
  const { page: p, log } = await open(browser, { email, width, init: WRAP });
  await go(p, path);
  await wait(p, 700);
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
const groupLabel = tr('registry.catalog.tasks.form.group');
const unitLabel = tr('registry.catalog.tasks.form.unit');
const groupOf = (key) => tr(`registry.catalog.tasks.group.${key}`);
const errOf = (d, label) =>
  d.getByLabel(new RegExp(`^${label}`)).evaluate((el) => document.getElementById(`${el.id}-error`)?.textContent ?? null);
const save = (d) => d.getByRole('button', { name: tr('common.actions.save') });

/** A task type through the form in `group`, then (optionally) one line of it with `status` and water hours. */
async function makeType(p, name, group, status) {
  await p.getByRole('button', { name: tr('registry.catalog.primary.tasks') }).click();
  await wait(p, 500);
  const d = dialog(p);
  await d.getByLabel(/^Ad/).fill(name);
  await d.getByLabel(new RegExp(`^${groupLabel}`)).selectOption({ label: groupOf(group) });
  await d.getByRole('button', { name: tr('common.actions.add') }).click();
  await wait(p, 900);
  return p.evaluate(
    async ([typed, st]) => {
      const { db } = await window.__mock('db');
      const { TASK_TYPES } = await window.__mock('fieldWork');
      const { useFarmScopeStore } = await window.__mock('../features/farm-scope/store/useFarmScopeStore').catch(() => ({}));
      void useFarmScopeStore;
      const type = TASK_TYPES.find((item) => item.name === typed);
      if (!type) return `not found ${typed}`;
      if (st) {
        const base = db.workEntries.find((entry) => entry.farmId === type.farmId && entry.status === 'COMPLETED');
        db.workEntries.push({ ...base, id: `we-A-${typed}`, taskTypeId: type.id, status: st, water: { lakeId: null, hoursMilli: 2500 } });
      }
      return `${type.id} ${type.group} ${type.farmId} line ${st ?? 'none'}`;
    },
    [name, status ?? null],
  );
}
const editOf = async (p, name) => {
  await p.getByRole('button', { name: `${tr('common.actions.edit')}: ${name}` }).click();
  await wait(p, 600);
  return dialog(p);
};
const setGroupAndSave = async (p, d, group, dbl = false) => {
  await d.getByLabel(new RegExp(`^${groupLabel}`)).selectOption({ label: groupOf(group) });
  if (dbl) await save(d).dblclick();
  else await save(d).click();
  await wait(p, 900);
};

try {
  for (const email of ['sahib@shoomla.az', 'menecer@shoomla.az']) {
    const who = email.split('@')[0];
    await step(`T ${who} water facts`, async () => {
      const { p, log } = await page('/registry/tasks', email);
      show(`T ${who} setup facts`, await makeType(p, 'A su faktlı', 'WATER', 'COMPLETED'));
      await wait(p, 4500);
      show(`T ${who} setup partial`, await makeType(p, 'A su qismən', 'WATER', 'PARTIAL'));
      await wait(p, 4500);
      show(`T ${who} setup empty`, await makeType(p, 'A su boş', 'WATER'));
      await wait(p, 4500);
      show(`T ${who} setup pending`, await makeType(p, 'A su gözləyən', 'WATER', 'PENDING'));
      await wait(p, 4500);
      show(`T ${who} setup general`, await makeType(p, 'A adi iş', 'GENERAL'));
      await wait(p, 4500);
      await clearLog(p);
      // A-1 / A-2 / A-8: refused out of WATER, double click one PATCH each.
      let d = await editOf(p, 'A su faktlı');
      for (const target of ['GENERAL', 'CHEMICAL']) {
        await setGroupAndSave(p, d, target, true);
        show(`T ${who} ${target} group error`, await errOf(d, groupLabel));
        show(`T ${who} ${target} toasts`, await toasts(p));
        show(`T ${who} ${target} dialogs`, await p.locator('[role="dialog"]').count());
        show(`T ${who} ${target} save enabled`, await save(d).isEnabled());
        show(`T ${who} ${target} aria-invalid`, await d.getByLabel(new RegExp(`^${groupLabel}`)).getAttribute('aria-invalid'));
      }
      show(`T ${who} patches after 2 dblclicks`, (await logOf(p, '^PATCH /v1/task-types/')).length);
      const box = await d.getByLabel(new RegExp(`^${groupLabel}`)).evaluate((el) => {
        const r = document.getElementById(`${el.id}-error`)?.getBoundingClientRect();
        const dl = el.closest('[role="dialog"]').getBoundingClientRect();
        return r ? `error x ${Math.round(r.x)}..${Math.round(r.right)} y ${Math.round(r.y)} h ${Math.round(r.height)}; dialog x ${Math.round(dl.x)}..${Math.round(dl.right)}` : null;
      });
      show(`T ${who} error box`, box);
      show(`T ${who} overflow`, await overflow(p));
      // A-3: back to WATER clears the error; saved.
      await d.getByLabel(new RegExp(`^${groupLabel}`)).selectOption({ label: groupOf('WATER') });
      show(`T ${who} A-3 error after change`, await errOf(d, groupLabel));
      // Escape with an open error.
      await p.keyboard.press('Escape');
      await wait(p, 500);
      show(`T ${who} Escape dialogs`, await p.locator('[role="dialog"]').count());
      const stored = await p.evaluate(async () => {
        const { TASK_TYPES } = await window.__mock('fieldWork');
        return TASK_TYPES.filter((t) => t.name.startsWith('A su') || t.name === 'A adi iş').map((t) => `${t.name}=${t.group}`);
      });
      show(`T ${who} stored groups after refusals`, stored);
      await wait(p, 4500);
      // PARTIAL counts as completed work.
      d = await editOf(p, 'A su qismən');
      await setGroupAndSave(p, d, 'GENERAL');
      show(`T ${who} PARTIAL group error`, await errOf(d, groupLabel));
      await p.keyboard.press('Escape');
      await wait(p, 4500);
      // A-4 / A-6 / A-5: saved.
      for (const [name, target, tag] of [['A su boş', 'GENERAL', 'A-4'], ['A su gözləyən', 'GENERAL', 'A-6'], ['A adi iş', 'WATER', 'A-5']]) {
        d = await editOf(p, name);
        await setGroupAndSave(p, d, target);
        show(`T ${who} ${tag} toast`, await toastAfter(p));
        show(`T ${who} ${tag} dialogs`, await p.locator('[role="dialog"]').count());
        await wait(p, 4500);
      }
      // A-7: unit + group on the faktlı type: unit rule first.
      d = await editOf(p, 'A su faktlı');
      const units = await d.getByLabel(new RegExp(`^${unitLabel}`)).evaluate((el) => [...el.options].map((o) => `${o.value}|${o.text}|${o.selected}`));
      const other = units.find((u) => !u.endsWith('|true') && !u.startsWith('__'));
      await d.getByLabel(new RegExp(`^${unitLabel}`)).selectOption(other.split('|')[0]);
      await setGroupAndSave(p, d, 'GENERAL');
      show(`T ${who} A-7 unit picked`, other);
      show(`T ${who} A-7 unit error`, await errOf(d, unitLabel));
      show(`T ${who} A-7 group error`, await errOf(d, groupLabel));
      await p.keyboard.press('Escape');
      await wait(p, 4500);
      // A different failure on the same save: 500 → the generic toast, no group error.
      await setStubs(p, [{ method: 'PATCH', re: '/v1/task-types/', status: 500, body: { error: { code: 'INTERNAL', message: 'x' } } }]);
      d = await editOf(p, 'A su faktlı');
      await setGroupAndSave(p, d, 'GENERAL');
      show(`T ${who} 500 toast`, await toastAfter(p));
      show(`T ${who} 500 group error`, await errOf(d, groupLabel));
      await setStubs(p, []);
      show(`T ${who} /v1>=400`, log.bad);
      show(`T ${who} console errors`, log.errors);
      await p.context().close();
    });
  }

  await step('R roles on task types and users', async () => {
    for (const email of ['muhasib@shoomla.az', 'baxis@shoomla.az', 'menecer@shoomla.az', 'teskilat@shoomla.az']) {
      const { p } = await page('/registry/tasks', email);
      const edits = await p.getByRole('button', { name: new RegExp(`^${tr('common.actions.edit')}: `) }).count();
      const add = await p.getByRole('button', { name: tr('registry.catalog.primary.tasks') }).count();
      await go(p, '/registry/users');
      const newUser = await p.getByRole('button', { name: 'Yeni istifadəçi' }).count();
      show(`R ${email} tasks edit buttons / add / users new / url`, [edits, add, newUser, p.url()]);
      await p.context().close();
    }
  });

  await step('V reset 500 on a fresh page', async () => {
    const { p, log } = await page('/registry/users');
    await setStubs(p, [{ method: 'POST', re: '/reset-password', status: 500, body: { error: { code: 'INTERNAL', message: 'x' } } }]);
    await p.getByRole('button', { name: 'Redaktə et: Tural Quliyev' }).click();
    await wait(p, 600);
    await dialog(p).getByRole('button', { name: 'Reset linki göndər' }).click();
    show('V 500 toast', await toastAfter(p));
    show('V /v1>=400', log.bad);
    await setStubs(p, []);
    await p.context().close();
  });

  await step('U users mail limit', async () => {
    const { p, log } = await page('/registry/users');
    const mails = (n) =>
      p.evaluate(async (count) => {
        const { db } = await window.__mock('db');
        const { USERS } = await window.__mock('fixtures');
        const { metaOf } = await window.__mock('users');
        const orgId = metaOf(USERS.find((user) => user.email === 'sahib@shoomla.az').id).orgId;
        if (count !== null) db.ownerMails.set(orgId, Array.from({ length: count }, () => Date.now() - 60000));
        return db.ownerMails.get(orgId)?.length ?? 0;
      }, n);
    show('U set 100', await mails(100));
    await clearLog(p);
    await p.getByRole('button', { name: 'Yeni istifadəçi' }).click();
    await wait(p, 500);
    let d = dialog(p);
    await d.getByLabel(/^Ad Soyad/).fill('Gate Mailcap');
    await d.getByLabel(/^E-poçt/).fill('gate.mailcap@shoomla.az');
    await d.getByRole('checkbox', { name: 'Quba Bağı' }).click();
    await d.getByLabel(/^Quba Bağı — rol/).selectOption('ACCOUNTANT');
    await d.getByRole('button', { name: 'Əlavə et' }).dblclick();
    show('U A-9 toast', await toastAfter(p));
    await wait(p, 500);
    show('U A-9 dialogs', await p.locator('[role="dialog"]').count());
    show('U A-9 fields kept', [await d.getByLabel(/^Ad Soyad/).inputValue(), await d.getByLabel(/^E-poçt/).inputValue()]);
    show('U A-9 posts', (await logOf(p, '^POST /v1/users ')).length);
    show('U A-9 add enabled', await d.getByRole('button', { name: 'Əlavə et' }).isEnabled());
    show('U A-9 mails after refusal', await mails(null));
    show('U A-9 overflow', await overflow(p));
    // Retry with the same dialog after the cap is lifted (rolling window): created.
    await wait(p, 4500);
    show('U set 99', await mails(99));
    await d.getByRole('button', { name: 'Əlavə et' }).click();
    show('U A-13 toast', await toastAfter(p));
    await wait(p, 600);
    show('U A-13 dialogs', await p.locator('[role="dialog"]').count());
    show('U A-13 listed', await p.getByText('Gate Mailcap').count());
    show('U A-13 mails', await mails(null));
    await wait(p, 4500);
    // A-10 reset at the cap, double click: one POST.
    await clearLog(p);
    await p.getByRole('button', { name: 'Redaktə et: Tural Quliyev' }).click();
    await wait(p, 600);
    d = dialog(p);
    await d.getByRole('button', { name: 'Reset linki göndər' }).dblclick();
    show('U A-10 toast', await toastAfter(p));
    show('U A-10 posts', (await logOf(p, 'reset-password')).length);
    show('U A-10 dialogs', await p.locator('[role="dialog"]').count());
    show('U A-10 overflow', await overflow(p));
    await p.keyboard.press('Escape');
    await wait(p, 4500);
    // A-11 resend at the cap (a fresh pending user whose invite is older than the interval).
    const pending = await p.evaluate(async () => {
      const { ACCOUNTS } = await window.__mock('users').then((m) => m).catch(() => ({}));
      return ACCOUNTS ? 'accounts exported' : 'no ACCOUNTS export';
    });
    show('U A-11 mock', pending);
    await p.getByRole('button', { name: 'Redaktə et: Aysel Quliyeva' }).click();
    await wait(p, 600);
    d = dialog(p);
    await d.getByRole('button', { name: 'Dəvəti yenidən göndər' }).click();
    show('U A-11 toast', await toastAfter(p));
    await p.keyboard.press('Escape');
    await wait(p, 4500);
    // A-11 interval: the user just created (invite now) → mock 429 3.2.4-9 → generic text.
    show('U set 0', await mails(0));
    await p.getByRole('button', { name: 'Redaktə et: Gate Mailcap' }).click();
    await wait(p, 600);
    d = dialog(p);
    await d.getByRole('button', { name: 'Dəvəti yenidən göndər' }).click();
    show('U interval toast (FX5a-11)', await toastAfter(p));
    await p.keyboard.press('Escape');
    await wait(p, 4500);
    // A-12 / A-14: reset answered 429 3.2.4-link-interval (stub) → generic; 500 → generic.
    for (const [tag, status, body] of [
      ['A-12 link-interval', 429, { error: { code: 'RATE_LIMITED', message: 'x', rule: '3.2.4-link-interval' } }],
      ['A-14 bare 429', 429, { error: { code: 'RATE_LIMITED', message: 'x' } }],
      ['500', 500, { error: { code: 'INTERNAL', message: 'x' } }],
    ]) {
      await setStubs(p, [{ method: 'POST', re: '/reset-password', status, body }]);
      await p.getByRole('button', { name: 'Redaktə et: Tural Quliyev' }).click();
      await wait(p, 600);
      await dialog(p).getByRole('button', { name: 'Reset linki göndər' }).click();
      show(`U ${tag} toast`, await toastAfter(p));
      await p.keyboard.press('Escape');
      await wait(p, 4500);
    }
    await setStubs(p, []);
    show('U /v1>=400', log.bad);
    show('U console errors', log.errors);
    await p.context().close();
  });
} finally {
  await browser.close();
}
