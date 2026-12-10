// UPR2 gate round 2 (R2-BRIEF item 2): the audit list row and detail of OTHER operations next to a per-user rights
// row: role_permissions_changed (PUT /roles/:role/permissions), user_updated (PATCH /users/:id name), party_updated
// (PATCH /parties/:id), a finance row (initial_investment_changed), each written by the API in this page, then read on
// /audit by its position in the API order. Usage: node b-others.mjs <width> <height>.
import { join } from 'node:path';
import { api, chromium, go, level, newPage, signIn } from '../r1/lib.mjs';
import { OUT, save } from './lib2.mjs';

const [width, height] = [Number(process.argv[2] ?? 1280), Number(process.argv[3] ?? 900)];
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
  await step('rightsSave', async () => {
    await page.getByRole('button', { name: 'Fərdi icazələr: Zaur Əliyev' }).click();
    const d = page.getByRole('dialog', { name: 'Fərdi icazələr — Zaur Əliyev' });
    await d.getByRole('group', { name: 'Texnika' }).waitFor();
    const now = await d.getByRole('group', { name: 'Texnika' }).getByRole('button', { pressed: true }).innerText();
    await level(d, 'Texnika', now === 'Tam' ? 'Baxır' : 'Tam').click();
    await d.getByRole('button', { name: 'Yadda saxla', exact: true }).click();
    await d.waitFor({ state: 'detached' });
    return now;
  });
  await step('writes', async () => {
    const out = {};
    const users = (await api(page, 'GET', '/users?limit=100')).body.data;
    const nigar = users.find((u) => /Nigar/.test(u.name)) ?? users.find((u) => u.role === 'ACCOUNTANT');
    out.user = { id: nigar?.id, status: (await api(page, 'PATCH', `/users/${nigar.id}`, { name: `${nigar.name} R2`, updatedAt: nigar.updatedAt })).status };
    const parties = (await api(page, 'GET', '/parties?farmId=f1&limit=50')).body?.data ?? [];
    const party = parties[0];
    out.party = party
      ? { id: party.id, status: (await api(page, 'PATCH', `/parties/${party.id}`, { farmId: 'f1', updatedAt: party.updatedAt, phone: '+994 50 111 22 33' })).status }
      : { none: true };
    const role = await api(page, 'PUT', '/roles/AGRONOMIST/permissions', { cells: [{ subject: 'agronomy', level: 'VIEW' }] });
    out.role = { status: role.status, error: role.body?.error?.message?.slice(0, 200) };
    const inv = await api(page, 'GET', '/farm-settings/initial-investment?farmId=f1');
    const put = await api(page, 'PUT', '/farm-settings/initial-investment', { farmId: 'f1', amount: 12345, updatedAt: inv.body?.data?.updatedAt ?? null });
    out.finance = { get: inv.status, status: put.status, error: put.body?.error?.message?.slice(0, 200) };
    return out;
  });
  const entries = (await api(page, 'GET', '/audit?limit=100&page=1')).body?.data ?? [];
  R.apiOps = entries.map((e) => e.operation);
  await go(page, '/audit');
  await page.getByRole('table').waitFor();
  await page.waitForTimeout(1500);
  await page.screenshot({ path: join(OUT, `b-audit-${width}.png`) });
  await step('rows', async () => {
    const out = {};
    for (const [index, entry] of entries.entries()) {
      if (index >= 50 || out[entry.operation]) continue;
      const row = page.getByRole('row').nth(index + 1);
      const cell = await row.getByRole('cell').nth(4).getAttribute('title');
      const btn = row.getByRole('button', { name: 'Ətraflı bax' });
      await btn.scrollIntoViewIfNeeded();
      await btn.click();
      const detail = page.getByRole('dialog', { name: 'Audit qeydinin təfsilatı' });
      await detail.waitFor();
      await page.waitForTimeout(250);
      const pairs = await detail.evaluate((node) =>
        [...node.querySelectorAll('dt')].map((dt) => [dt.textContent, dt.nextElementSibling?.textContent]),
      );
      const box = await detail.boundingBox();
      await page.keyboard.press('Escape');
      await detail.waitFor({ state: 'detached' });
      out[entry.operation] = {
        index,
        apiDiff: entry.diff,
        rowText: (await row.innerText()).replace(/\s+/g, ' ').slice(0, 220),
        changeCell: cell,
        detail: pairs.slice(5),
        detailInside: box ? box.x >= 0 && box.x + box.width <= width : null,
      };
    }
    return out;
  });
  R.pageErrors = pageErrors;
  await context.close();
} finally {
  save(`b-others-${width}.json`, R);
  await browser.close();
}
