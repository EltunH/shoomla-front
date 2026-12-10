// UPR2 gate round 2 (scripts/parity/gates/upr/R2-BRIEF.md items 1 and 2, audit side): G-5 held save / held reset,
// G-1 list + detail after a save, a reset and a scope cut, G-3 the scope cut's «new» side, and the audit rows of other
// operations (role_permissions_changed, user_updated, party_updated, a finance row): list cell + detail. Also a data
// scan of every journal entry: which non-rights rows have a part with old === new (the only place the G-1
// `unchanged` rule can change another operation's rendering). Usage: node a-fixes.mjs <width> <height>.
import { join } from 'node:path';
import { addRule, api, chromium, go, level, newPage, signIn } from '../r1/lib.mjs';
import { OUT, save } from './lib2.mjs';

const [width, height] = [Number(process.argv[2] ?? 1280), Number(process.argv[3] ?? 900)];
const ZAUR = 'Zaur Əliyev';
const R = { width, errors: {} };
const step = async (name, fn) => {
  try {
    R[name] = await fn();
  } catch (error) {
    R.errors[name] = String(error).slice(0, 500);
  }
};
const browser = await chromium.launch();
try {
  const { context, page } = await newPage(browser, width, height, 'all');
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(String(error).slice(0, 300)));
  await signIn(page, 'sahib@shoomla.az');
  const dialog = page.getByRole('dialog', { name: `Fərdi icazələr — ${ZAUR}` });
  const dismiss = dialog.getByRole('button', { name: 'İmtina', exact: true });
  const saveBtn = dialog.getByRole('button', { name: 'Yadda saxla', exact: true });
  const open = async () => {
    const button = page.getByRole('button', { name: `Fərdi icazələr: ${ZAUR}` });
    await button.scrollIntoViewIfNeeded();
    await button.click();
    await dialog.getByRole('group', { name: 'Maliyyə' }).waitFor();
    await page.waitForTimeout(400);
  };
  const footer = async (d) => {
    const out = {};
    for (const name of ['Yadda saxla', 'İmtina', 'Rola qaytar']) {
      const b = d.getByRole('button', { name, exact: true, includeHidden: true });
      if (!(await b.count())) continue;
      const box = await b.boundingBox();
      out[name] = {
        disabled: await b.isDisabled(),
        busy: await b.getAttribute('aria-busy'),
        inside: box ? box.x >= 0 && box.x + box.width <= width && box.y + box.height <= height : null,
      };
    }
    return out;
  };

  await step('G5_save', async () => {
    await open();
    await dialog.getByRole('switch', { name: 'Maliyyə: Pul məbləğlərini görür' }).click();
    await level(dialog, 'Maliyyə', 'Baxır').click();
    const before = await footer(dialog);
    await addRule(page, { method: 'PUT', url: '/users/u-agr/permissions', delay: 2000, once: true });
    await saveBtn.click();
    await page.waitForTimeout(300);
    const during = await footer(dialog);
    // A forced click on the disabled «İmtina» and Escape while held: nothing may close or ask.
    await dismiss.click({ force: true }).catch(() => undefined);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(200);
    const stillOpen = await dialog.isVisible();
    const ask = await page.getByRole('dialog', { name: 'Yazdıqlarınız yadda saxlanmayıb. Bağlansın?' }).count();
    await dialog.waitFor({ state: 'detached', timeout: 5000 });
    return { before, during, stillOpen, ask, closedAfter: true };
  });
  await step('G5_reset', async () => {
    await open();
    const before = await footer(dialog);
    await addRule(page, { method: 'DELETE', url: '/users/u-agr/permissions', delay: 2000, once: true });
    await dialog.getByRole('button', { name: 'Rola qaytar' }).click();
    const confirm = page.getByRole('dialog', { name: `${ZAUR} rolun icazələrinə qaytarılsın?` });
    await confirm.getByRole('button', { name: 'Rola qaytar' }).click();
    await page.waitForTimeout(300);
    const hidden = page.getByRole('dialog', { name: `Fərdi icazələr — ${ZAUR}`, includeHidden: true });
    const during = await footer(hidden);
    const confirmBtn = await confirm
      .getByRole('button', { name: 'Rola qaytar' })
      .isDisabled()
      .catch(() => 'gone');
    await hidden.waitFor({ state: 'detached', timeout: 5000 });
    return { before, during, confirmBtn, closedAfter: true };
  });
  await step('resave', async () => {
    await open();
    await dialog.getByRole('switch', { name: 'Maliyyə: Pul məbləğlərini görür' }).click();
    await level(dialog, 'Maliyyə', 'Baxır').click();
    await saveBtn.click();
    await dialog.waitFor({ state: 'detached' });
    return true;
  });
  await step('G3_setup', async () => {
    const sebuhi = async () => (await api(page, 'GET', '/users?limit=100')).body.data.find((u) => u.id === 'u-sebuhi');
    const s0 = await sebuhi();
    const out = { before: { role: s0.role, farmRoles: s0.farmRoles, farms: s0.farms?.map((f) => f.id) } };
    out.toAgr = (await api(page, 'PATCH', '/users/u-sebuhi', { role: 'AGRONOMIST', updatedAt: s0.updatedAt })).status;
    const row = (await api(page, 'GET', '/users/u-sebuhi/permissions?farmId=f2')).body.data;
    out.agrOnF2 = { audit: row.modules.audit, machinery: row.modules.machinery };
    const own = row.modules.audit === 'NONE' ? 'VIEW' : 'NONE';
    out.own = own;
    out.put = (
      await api(page, 'PUT', '/users/u-sebuhi/permissions', {
        farmId: 'f2',
        modules: { ...row.modules, audit: own },
        toggles: row.toggles.map(({ module, key, on }) => ({ module, key, on })),
        updatedAt: row.updatedAt,
      })
    ).status;
    const managerRow = (await api(page, 'GET', '/roles?farmId=f2')).body.data.find((r) => r.role === 'MANAGER');
    out.managerAuditOnF2 = managerRow?.modules?.audit;
    out.cut = (
      await api(page, 'PATCH', '/users/u-sebuhi', {
        role: 'MANAGER',
        scope: { allFarms: false, farmIds: ['f1'] },
        updatedAt: (await sebuhi()).updatedAt,
      })
    ).status;
    return out;
  });

  // Every journal entry (API, newest first, as the screen orders them).
  const entries = [];
  await step('scan', async () => {
    for (let p = 1; p < 60; p += 1) {
      const res = await api(page, 'GET', `/audit?limit=100&page=${p}`);
      const data = res.body?.data ?? [];
      entries.push(...data);
      if (data.length < 100) break;
    }
    const ops = {};
    const unchangedOther = [];
    for (const e of entries) {
      ops[e.operation] = (ops[e.operation] ?? 0) + 1;
      const same = (e.diff ?? []).filter((d) => d.old != null && JSON.stringify(d.old) === JSON.stringify(d.new));
      if (same.length && !e.operation.startsWith('user_permissions_'))
        unchangedOther.push({ op: e.operation, fields: same.map((d) => d.field) });
    }
    return { total: entries.length, ops, unchangedOtherCount: unchangedOther.length, unchangedOther: unchangedOther.slice(0, 20) };
  });

  // The screen: change cells of page 1 (G-1 rows) and the detail of one row per checked operation.
  await go(page, '/audit');
  await page.getByRole('table').waitFor();
  await page.waitForTimeout(1500);
  await step('G1_list', async () => {
    const rows = page.getByRole('row').filter({ hasText: 'İstifadəçilər' });
    const out = [];
    for (let at = 0; at < (await rows.count()); at += 1) {
      const text = await rows.nth(at).innerText();
      if (!/dəyişdi|təmizləndi/.test(text)) continue;
      out.push({ text: text.replace(/\s+/g, ' ').slice(0, 120), change: await rows.nth(at).getByRole('cell').nth(4).getAttribute('title') });
    }
    return out;
  });
  await page.screenshot({ path: join(OUT, `a-audit-${width}.png`) });
  const detailOf = async (rowLocator, tag) => {
    const btn = rowLocator.getByRole('button', { name: 'Ətraflı bax' });
    await btn.scrollIntoViewIfNeeded();
    await btn.click();
    const detail = page.getByRole('dialog', { name: 'Audit qeydinin təfsilatı' });
    await detail.waitFor();
    await page.waitForTimeout(300);
    const pairs = await detail.evaluate((node) =>
      [...node.querySelectorAll('dt')].map((dt) => [dt.textContent, dt.nextElementSibling?.textContent]),
    );
    const box = await detail.boundingBox();
    if (tag) await page.screenshot({ path: join(OUT, `a-detail-${tag}-${width}.png`) });
    await page.keyboard.press('Escape');
    await detail.waitFor({ state: 'detached' });
    return { pairs, inside: box ? box.x >= 0 && box.x + box.width <= width : null };
  };
  await step('G1_detail_changed', async () =>
    detailOf(page.getByRole('row').filter({ hasText: 'dəyişdi' }).filter({ hasText: `Ad: ${ZAUR}` }).first(), 'changed'),
  );
  await step('G1_detail_cleared', async () =>
    detailOf(page.getByRole('row').filter({ hasText: 'təmizləndi' }).filter({ hasText: 'Ad: Səbuhi' }).first(), 'cleared'),
  );

  // Other operations: the screen's operation filter is not used; the row is found by its position in the API order
  // (the screen's default order is the API's), paging the screen when needed.
  await step('others', async () => {
    const wanted = ['role_permissions_changed', 'user_updated', 'party_updated', 'payment_recorded', 'finance_event_created', 'income_created', 'expense_created'];
    const firstFinance = entries.findIndex((e) => e.sourceModule === 'finance');
    const picks = {};
    for (const op of wanted) {
      const index = entries.findIndex((e) => e.operation === op);
      if (index >= 0) picks[op] = index;
    }
    if (firstFinance >= 0) picks[`finance:${entries[firstFinance].operation}`] = firstFinance;
    const out = {};
    for (const [op, index] of Object.entries(picks)) {
      const pageNo = Math.floor(index / 50) + 1;
      if (pageNo > 1) {
        out[op] = { index, skipped: `on screen page ${pageNo}` };
        continue;
      }
      const row = page.getByRole('row').nth(index + 1);
      const entry = entries[index];
      const cell = await row.getByRole('cell').nth(4).getAttribute('title');
      const rowText = (await row.innerText()).replace(/\s+/g, ' ');
      out[op] = {
        index,
        apiDiff: entry.diff,
        rowText: rowText.slice(0, 200),
        changeCell: cell,
        arrows: (cell?.match(/→/g) || []).length,
        detail: await detailOf(row, op.replace(/[^a-z]/g, '')),
      };
    }
    return out;
  });
  R.pageErrors = pageErrors;
  await context.close();
} finally {
  save(`a-fixes-${width}.json`, R);
  await browser.close();
}
