// Gate BG1b checker E: app «Əmək & Ödəniş» (RS4b): pay period / day picks and their readers, the salary start month
// (input edges, confirm modal: Escape, outside click, Geri, double click, busy, 422 window, 409 from another tab,
// orchard switch), roles and «Bütün bağlar».
// Usage: node scripts/parity/gates/bg1b/E-app-pay.mjs [width=1280] [part=all: seg|month|conflict|roles]
import {
  launchLocked, openCfg, show, wait, toasts, clearToasts, toastAfter, reqs, resetReqs, pickFarm, runPart, dlg, style,
  registryTab,
} from './E-h.mjs';
import { financeTab } from '../../s3-rc/rcx-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const MONTH = 'Maaş uçotunun başlanğıc ayı';
const browser = await launchLocked();
const card = (p) => p.locator('main section').filter({ has: p.getByRole('heading', { name: 'Əmək & Ödəniş' }) });
const rowTexts = (p) => card(p).locator(':scope > div:not(:first-child)').evaluateAll((a) => a.map((r) => `${r.querySelector('p').innerText}|h${Math.round(r.getBoundingClientRect().height)}: ${r.lastElementChild.innerText.replace(/\n/g, ' + ')}`));
const monthInput = (p) => p.getByLabel(MONTH, { exact: true });
const ask = (p) => card(p).getByRole('button', { name: 'Təsdiqlə…' });
const alerts = (p) => card(p).locator('[role="alert"]').allInnerTexts();
const dialogs = (p) => p.locator('[role="dialog"], [role="alertdialog"]').count();
const kassaChips = (p) => p.locator('main').evaluate((m) => [...new Set(m.innerText.split('\n').filter((x) => /qrafik|həftəlik|aylıq/i.test(x)))].slice(0, 8));

try {
  await runPart('seg', part, async () => {
    const p = await openCfg(browser, width);
    show('rows', await rowTexts(p));
    await financeTab(p, width, 'Kassa'); await wait(p, 1000);
    show('kassa chips before', await kassaChips(p));
    await registryTab(p, width, 'config');
    const period = card(p).getByRole('group', { name: 'İşçi ödəniş dövrü' });
    await resetReqs(p); await clearToasts(p);
    await period.getByRole('button', { name: 'Həftəlik', exact: true }).click(); await wait(p, 600);
    show('current period again', { req: await reqs(p), toast: await toasts(p) });
    await period.getByRole('button', { name: '2 həftəlik', exact: true }).click();
    show('period 2 həftəlik toast', await toastAfter(p)); await wait(p, 500);
    show('period req / pressed', [await reqs(p), await period.locator('[aria-pressed="true"]').allInnerTexts()]);
    await clearToasts(p); await resetReqs(p);
    const day = card(p).getByRole('group', { name: 'Ödəniş günü (həftəlik dövrdə)' });
    await day.getByRole('button', { name: 'C.', exact: true }).click(); await wait(p, 600);
    show('current day again', { req: await reqs(p), toast: await toasts(p) });
    await day.getByRole('button', { name: 'B.', exact: true }).click();
    show('day B. toast', await toastAfter(p)); await wait(p, 500);
    show('day req / pressed', [await reqs(p), await day.locator('[aria-pressed="true"]').allInnerTexts()]);
    show('segment hover cursor', await period.getByRole('button', { name: 'Aylıq' }).evaluate((b) => getComputedStyle(b).cursor));
    await financeTab(p, width, 'Kassa'); await wait(p, 1000);
    show('kassa chips after 2 həftəlik / B.', await kassaChips(p));
    show('kassa due lines', await p.locator('main').evaluate((m) => m.innerText.split('\n').filter((x) => /ödəniş günü|son tarix|gecik|bu gün/i.test(x)).slice(0, 8)));
    await registryTab(p, width, 'config');
    await card(p).getByRole('group', { name: 'İşçi ödəniş dövrü' }).getByRole('button', { name: 'Aylıq' }).click(); await wait(p, 900);
    await financeTab(p, width, 'Kassa'); await wait(p, 1000);
    show('kassa chips after Aylıq', await kassaChips(p));
    await registryTab(p, width, 'config');
    await pickFarm(p, 'Şamaxı Bağı'); await wait(p, 700);
    show('Şamaxı rows (own values)', await rowTexts(p));
  });

  await runPart('month', part, async () => {
    const p = await openCfg(browser, width);
    show('Quba row', (await rowTexts(p))[1]);
    await pickFarm(p, 'Şamaxı Bağı'); await wait(p, 700);
    show('Şamaxı input', await style(monthInput(p)));
    show('Şamaxı input max / type', await monthInput(p).evaluate((i) => `${i.type}|max ${i.max}|min ${i.min}`));
    show('ask empty', [await style(ask(p)), await ask(p).isDisabled()]);
    await ask(p).click({ force: true, timeout: 1500 }).catch(() => undefined); await wait(p, 300);
    show('ask empty click: dialogs', await dialogs(p));
    for (const m of ['2027-01', '2026-12', '2019-01', '2026-08']) {
      await monthInput(p).fill(m); await wait(p, 200);
      show(`month ${m}`, { disabled: await ask(p).isDisabled(), alerts: await alerts(p), btn: await style(ask(p)) });
    }
    // far past: the backend window (422)
    await monthInput(p).fill('2019-01'); await ask(p).click(); await wait(p, 500);
    show('2019-01 dialog text', (await dlg(p).innerText()).replace(/\n+/g, ' / '));
    await resetReqs(p);
    await dlg(p).getByRole('button', { name: 'Təsdiq edirəm' }).click(); await wait(p, 1200);
    show('2019-01 confirm', { req: await reqs(p), dialogs: await dialogs(p), alerts: await alerts(p), toast: await toasts(p), input: await monthInput(p).inputValue().catch(() => null) });
    await clearToasts(p);
    await monthInput(p).fill('2026-08'); await wait(p, 200);
    show('alerts after a new month', await alerts(p));
    await ask(p).click(); await wait(p, 500);
    show('dialog box', await dlg(p).evaluate((d) => { const r = d.getBoundingClientRect(); const c = getComputedStyle(d); return `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}|r${c.borderRadius}|${c.padding}|${d.innerText.replace(/\n+/g, ' / ')}`; }));
    show('dialog title / text', await dlg(p).evaluate((d) => [...d.querySelectorAll('h2, p')].map((e) => `${e.innerText.slice(0, 60)}|${getComputedStyle(e).fontSize}/${getComputedStyle(e).fontWeight}|${getComputedStyle(e).color}`)));
    show('dialog buttons', await dlg(p).locator('button').evaluateAll((a) => a.map((b) => `${b.innerText || b.getAttribute('aria-label')}|${Math.round(b.getBoundingClientRect().width)}x${Math.round(b.getBoundingClientRect().height)}|${getComputedStyle(b).backgroundColor}|${getComputedStyle(b).color}`)));
    show('overlay', await p.evaluate(() => { const o = [...document.querySelectorAll('div')].find((e) => getComputedStyle(e).position === 'fixed' && /rgba\(15, 23, 42/.test(getComputedStyle(e).backgroundColor)); return o ? `${getComputedStyle(o).backgroundColor}|z ${getComputedStyle(o).zIndex}` : null; }));
    await p.keyboard.press('Escape'); await wait(p, 400);
    show('Escape', { dialogs: await dialogs(p), input: await monthInput(p).inputValue() });
    await ask(p).click(); await wait(p, 400);
    await p.mouse.click(5, 5); await wait(p, 400);
    show('outside click', { dialogs: await dialogs(p), input: await monthInput(p).inputValue() });
    await ask(p).click(); await wait(p, 400);
    await dlg(p).getByRole('button', { name: 'Geri' }).click(); await wait(p, 400);
    show('Geri', { dialogs: await dialogs(p), input: await monthInput(p).inputValue(), req: await reqs(p) });
    // orchard switch clears the draft
    await pickFarm(p, 'Quba Bağı'); await wait(p, 500); await pickFarm(p, 'Şamaxı Bağı'); await wait(p, 700);
    show('switch back: input', await monthInput(p).inputValue());
    // busy + double click
    await monthInput(p).fill('2026-08');
    await ask(p).click(); await wait(p, 400);
    await p.evaluate(() => { const orig = window.fetch; window.fetch = async (i, init) => { if ((init?.method ?? '') === 'PUT') await new Promise((r) => setTimeout(r, 1500)); return orig(i, init); }; });
    await resetReqs(p); await clearToasts(p);
    const confirm = dlg(p).getByRole('button', { name: 'Təsdiq edirəm' });
    await confirm.click(); await wait(p, 250);
    show('confirm busy', await confirm.evaluate((b) => `dis=${b.disabled}|busy=${b.getAttribute('aria-busy')}|${b.innerText}|svg=${!!b.querySelector('svg.animate-spin')}`).catch((e) => String(e).slice(0, 80)));
    await confirm.click({ force: true, timeout: 800 }).catch(() => undefined);
    await wait(p, 2200);
    show('after confirm', { req: await reqs(p), dialogs: await dialogs(p), toast: await toasts(p), row: (await rowTexts(p))[1] });
    await financeTab(p, width, 'Kassa'); await wait(p, 1200);
    show('Bu gün salary lines', await p.locator('main').evaluate((m) => m.innerText.split('\n').filter((x) => /maaş/i.test(x)).slice(0, 10)));
  });

  await runPart('conflict', part, async () => {
    const p = await openCfg(browser, width);
    await pickFarm(p, 'Şamaxı Bağı'); await wait(p, 700);
    // «another tab» writes 2026-07 just before this tab's PUT reaches the mock
    await p.evaluate(() => { const orig = window.fetch; window.fetch = async (i, init) => { if ((init?.method ?? '') === 'PUT' && String(i).includes('salary-start') && !window.__other) { window.__other = 1; const b = JSON.parse(init.body); await orig(i, { ...init, body: JSON.stringify({ ...b, month: '2026-07' }) }); } return orig(i, init); }; });
    await monthInput(p).fill('2026-08'); await ask(p).click(); await wait(p, 400);
    await dlg(p).getByRole('button', { name: 'Təsdiq edirəm' }).click(); await wait(p, 1500);
    show('409 DUPLICATE', { dialogs: await dialogs(p), toast: await toasts(p), row: (await rowTexts(p))[1] });
  });

  await runPart('roles', part, async () => {
    for (const [email, farm] of [['muhasib@shoomla.az', null], ['muhasib@shoomla.az', 'Şamaxı Bağı'], ['menecer@shoomla.az', 'Şamaxı Bağı'], ['baxis@shoomla.az', null], ['teskilat@shoomla.az', 'Bütün bağlar'], ['sahib@shoomla.az', 'Bütün bağlar'], ['yeni@shoomla.az', null], ['sezon@shoomla.az', null]]) {
      const p = await openCfg(browser, width, email);
      if (farm) { await pickFarm(p, farm).catch((e) => show('pick fail', String(e).slice(0, 100))); await wait(p, 700); }
      show(`== ${email} ${farm ?? '(own)'}`, await rowTexts(p));
      show('groups / inputs in card', [await card(p).locator('[role="group"]').count(), await card(p).locator('input').count()]);
      await p.context().close();
    }
  });
} finally {
  await browser.close();
}
