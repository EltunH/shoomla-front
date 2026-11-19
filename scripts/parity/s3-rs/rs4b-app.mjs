// Group RS slice RS4b (Registry «Tənzimləmələr» › «Əmək & Ödəniş»), app side, MSW mock (Sahib, Quba Bağı unless named),
// to compare with rs4-proto.mjs parts seg, month, storage, roles, allfarms. Parts: layout (the card, rows, segments),
// seg (period and day picks, toasts, the same chip again; the Kassa & Balanslar crew chip reads them), month (the four
// row states, the input, «Təsdiqlə…», the confirm, «Geri», Escape, confirm, a future month, the orchard switch; the
// «Bu gün» salary groups read it), roles (Mühasib, Menecer), allfarms.
// Usage: node scripts/parity/s3-rs/rs4b-app.mjs [width=1280] [part=all]   (app dev server on :5173)
import { chromium, start, show, wait, toasts, clearToasts, toastAfter, dlg, pickFarm, financeTab, registryTab } from '../s3-rc/rcx-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const on = (name) => part === 'all' || part === name;
const browser = await chromium.launch();
const MONTH = 'Maaş uçotunun başlanğıc ayı';

async function run(name, fn) {
  if (!on(name)) return;
  try { await fn(); } catch (e) { show(`ERROR ${name}`, String(e).slice(0, 300)); }
}
const open = async (email) => {
  const p = await start(browser, '/registry/config', width, email);
  await p.getByRole('heading', { name: 'Əmək & Ödəniş' }).waitFor({ timeout: 8000 }).catch(() => undefined);
  await wait(p, 300);
  return p;
};
const card = (p) => p.locator('main section').filter({ has: p.getByRole('heading', { name: 'Əmək & Ödəniş' }) });
const rowTexts = (p) => card(p).locator(':scope > div:not(:first-child)').evaluateAll((a) => a.map((r) => `${r.querySelector('p').innerText}|${Math.round(r.getBoundingClientRect().height)}: ${r.lastElementChild.innerText.replace(/\n/g, ' + ')}`));
const box = (loc) => loc.evaluate((e) => { const c = getComputedStyle(e); const r = e.getBoundingClientRect(); return `${(e.innerText ?? e.value ?? '').trim().slice(0, 80)}|${Math.round(r.width)}x${Math.round(r.height)}|${c.fontSize}/${c.fontWeight}|${c.color}|${c.backgroundColor}|${c.cursor}|r${c.borderRadius}`; });
const monthInput = (p) => p.getByLabel(MONTH, { exact: true });
const ask = (p) => card(p).getByRole('button', { name: 'Təsdiqlə…' });

try {
  await run('layout', async () => {
    const p = await open();
    show('L card', await card(p).evaluate((s) => { const r = s.getBoundingClientRect(); return `${Math.round(r.x)} ${Math.round(r.width)}x${Math.round(r.height)}`; }));
    show('L heads order', await p.locator('main section h2').allInnerTexts());
    show('L rows', await rowTexts(p));
    show('L segments', await card(p).locator('[role="group"]').evaluateAll((a) => a.map((g) => `${g.getAttribute('aria-label')}: ${[...g.querySelectorAll('button')].map((b) => `${b.innerText}${b.getAttribute('aria-pressed') === 'true' ? '*' : ''} ${Math.round(b.getBoundingClientRect().width)}x${Math.round(b.getBoundingClientRect().height)}`).join(' · ')}`)));
    show('L storage card', await p.getByText('Brauzer yaddaşı').count());
    show('L page width / scroll', await p.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]));
  });

  await run('seg', async () => {
    const p = await open();
    const period = card(p).getByRole('group', { name: 'İşçi ödəniş dövrü' });
    await clearToasts(p);
    await period.getByRole('button', { name: '2 həftəlik' }).click(); show('S period toast', await toastAfter(p)); await wait(p, 500);
    show('S period pressed', await period.locator('[aria-pressed="true"]').allInnerTexts());
    await clearToasts(p);
    await period.getByRole('button', { name: '2 həftəlik' }).click(); await wait(p, 800);
    show('S same period again: toasts', await toasts(p));
    const day = card(p).getByRole('group', { name: 'Ödəniş günü (həftəlik dövrdə)' });
    await day.getByRole('button', { name: 'B.', exact: true }).click(); show('S day toast', await toastAfter(p)); await wait(p, 500);
    show('S day pressed', await day.locator('[aria-pressed="true"]').allInnerTexts());
    await financeTab(p, width, 'Kassa'); await wait(p, 900);
    show('S balances cycle chips', await p.locator('main').evaluate((m) => [...new Set(m.innerText.split('\n').filter((x) => /həftəlik|aylıq/.test(x)))].slice(0, 6)));
    await registryTab(p, width, 'config');
    await card(p).getByRole('group', { name: 'İşçi ödəniş dövrü' }).getByRole('button', { name: 'Aylıq' }).click(); await wait(p, 900);
    await financeTab(p, width, 'Kassa'); await wait(p, 900);
    show('S balances cycle chips after Aylıq', await p.locator('main').evaluate((m) => [...new Set(m.innerText.split('\n').filter((x) => /həftəlik|aylıq/.test(x)))].slice(0, 6)));
  });

  await run('month', async () => {
    const p = await open();
    show('M Quba row', (await rowTexts(p))[1]);
    await pickFarm(p, 'Şamaxı Bağı'); await wait(p, 600);
    show('M Şamaxı input / ask', [await box(monthInput(p)), await box(ask(p)), await ask(p).isDisabled()]);
    await ask(p).click({ force: true }); await wait(p, 300);
    show('M empty ask click: dialogs', await p.locator('[role="dialog"]').count());
    await monthInput(p).fill('2026-08');
    show('M 2026-08 ask', [await box(ask(p)), await ask(p).isDisabled()]);
    await ask(p).click(); await wait(p, 500);
    show('M dialog', await dlg(p).evaluate((d) => { const r = d.getBoundingClientRect(); return `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}|${d.innerText.replace(/\n+/g, ' / ')}`; }));
    show('M dialog buttons', await dlg(p).locator('button').evaluateAll((a) => a.map((b) => `${b.innerText || b.getAttribute('aria-label')} ${Math.round(b.getBoundingClientRect().width)}x${Math.round(b.getBoundingClientRect().height)} ${getComputedStyle(b).backgroundColor}`)));
    await p.keyboard.press('Escape'); await wait(p, 400);
    show('M Escape: dialogs / input', [await p.locator('[role="dialog"]').count(), await monthInput(p).inputValue()]);
    await ask(p).click(); await wait(p, 400);
    await dlg(p).getByRole('button', { name: 'Geri' }).click(); await wait(p, 400);
    show('M Geri: dialogs / input / row', [await p.locator('[role="dialog"]').count(), await monthInput(p).inputValue(), (await rowTexts(p))[1]]);
    await monthInput(p).fill('2099-12'); await wait(p, 200);
    show('M 2099-12: ask disabled / error', [await ask(p).isDisabled(), await card(p).locator('[role="alert"]').allInnerTexts()]);
    await monthInput(p).fill('2026-05');
    await pickFarm(p, 'Quba Bağı'); await wait(p, 500); await pickFarm(p, 'Şamaxı Bağı'); await wait(p, 600);
    show('M switch back: input', await monthInput(p).inputValue());
    await monthInput(p).fill('2026-08');
    await ask(p).click(); await wait(p, 400);
    await clearToasts(p);
    await dlg(p).getByRole('button', { name: 'Təsdiq edirəm' }).dblclick(); show('M confirm toast', await toastAfter(p)); await wait(p, 800);
    show('M after confirm: dialogs / row', [await p.locator('[role="dialog"]').count(), (await rowTexts(p))[1]]);
    await financeTab(p, width, 'Kassa'); await wait(p, 1000);
    show('M Bu gün salary lines', await p.locator('main').evaluate((m) => m.innerText.split('\n').filter((x) => /maaş/i.test(x)).slice(0, 8)));
  });

  await run('roles', async () => {
    const p = await open('muhasib@shoomla.az');
    show('Ro Mühasib rows', await rowTexts(p));
    const m = await open('menecer@shoomla.az');
    await pickFarm(m, 'Şamaxı Bağı'); await wait(m, 600);
    show('Ro Menecer Şamaxı rows', await rowTexts(m));
  });

  await run('allfarms', async () => {
    const p = await open('teskilat@shoomla.az');
    await pickFarm(p, 'Bütün bağlar'); await wait(p, 600);
    show('A rows', await rowTexts(p));
  });
} finally {
  await browser.close();
}
