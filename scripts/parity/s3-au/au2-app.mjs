// S3 group AU slice AU2, app side (docs/inventory/drafts/registry-party-form-au2.md F-1 .. F-20, B-1 .. B-23; owner
// Q422 a): the party form save gate, the phone filter (typed, pasted, 26 characters), the placeholders per type, a
// same-type duplicate (selected, closed, nothing written), another type's name (clash text, open), renames, a double
// click; then two quick-add readers with a used name (the Tara «alış» supplier, the land wizard landowner): the
// existing party lands in the caller's field. http://localhost:5173 (MSW mock), Sahib on Quba Bağı. One page, client
// routes only (a reload resets the mock).
// Usage: node scripts/parity/s3-au/au2-app.mjs [width]
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const wait = (p, ms = 500) => p.waitForTimeout(ms);
const step = async (tag, fn) => { try { await fn(); } catch (e) { show(`${tag} FAILED`, String(e).split('\n')[0]); } };
const spa = async (p, path) => {
  await p.evaluate((to) => { history.pushState({}, '', to); dispatchEvent(new PopStateEvent('popstate')); }, path);
  await p.waitForLoadState('networkidle');
  await wait(p, 1200);
};
const toasts = (p) => p.evaluate(() => (document.querySelector('[data-toaster]')?.innerText ?? '').split('\n').map((t) => t.trim()).filter(Boolean));
const clearToasts = async (p) => { for (let i = 0; i < 40 && (await toasts(p)).length; i += 1) await wait(p, 200); };
const dialogs = (p) => p.evaluate(() => [...document.querySelectorAll('[role=dialog]')].map((d) => d.querySelector('h2')?.innerText ?? d.innerText.slice(0, 30)));
const top = (p) => p.locator('[role=dialog]').last();
const rows = (p) => p.locator('main ul > li, main table tbody tr').filter({ visible: true }).count();
const closeAll = async (p) => { for (let i = 0; i < 3 && (await dialogs(p)).length; i += 1) { await p.keyboard.press('Escape'); await wait(p, 300); } };
const openNew = async (p, button) => {
  await p.locator('main').getByRole('button', { name: button }).first().click();
  await wait(p, 600);
  return { name: top(p).getByLabel(/^Ad/), save: top(p).getByRole('button', { name: /^(Əlavə et|Yadda saxla)$/ }) };
};

try {
  const p = await openApp(browser, '/registry/customers', width);
  await p.waitForLoadState('networkidle');
  await wait(p, 1000);
  await step('G gate', async () => {
    const { name, save } = await openNew(p, 'Yeni müştəri');
    for (const v of ['', 'a', '  a  ', 'ab', ' a b ']) {
      await name.fill(v);
      await wait(p, 150);
      show(`G «${v}»`, { disabled: await save.isDisabled(), bg: await save.evaluate((b) => getComputedStyle(b).backgroundColor), cursor: await save.evaluate((b) => getComputedStyle(b).cursor) });
    }
    await name.fill('a'.repeat(130));
    show('G 130 kept', (await name.inputValue()).length);
  });
  await step('H phone', async () => {
    const tel = top(p).getByLabel(/^Telefon/);
    show('H attrs', await tel.evaluate((i) => `type ${i.type} inputmode ${i.inputMode} max ${i.maxLength} ph ${i.placeholder}`));
    for (const v of ['+994 (50) abc-12 x34', 'abc', '050.123.45.67', '50a1b', '12345678901234567890123456']) {
      await tel.fill('');
      await tel.pressSequentially(v);
      show(`H typed «${v}»`, await tel.inputValue());
    }
    await tel.fill('');
    await tel.focus();
    await p.evaluate(() => navigator.clipboard?.writeText?.('+994 abc 12 345 67 89 0000000').catch(() => {}));
    await tel.evaluate((i) => {
      const data = new DataTransfer();
      data.setData('text/plain', '+994 abc 12 345 67 89 0000000');
      i.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }));
    });
    await p.keyboard.insertText('+994 abc 12 345 67 89 0000000');
    show('H pasted (insertText)', await tel.inputValue());
    await closeAll(p);
  });
  await step('F placeholders', async () => {
    for (const [path, button] of [['/registry/customers', 'Yeni müştəri'], ['/registry/suppliers', 'Yeni təchizatçı'], ['/registry/landowners', 'Yeni torpaq sahibi']]) {
      await spa(p, path);
      await openNew(p, button);
      show(`F ${button}`, await top(p).evaluate((d) => [...d.querySelectorAll('input, textarea, select')].map((i) => `${i.closest('div')?.parentElement?.querySelector('label')?.innerText.trim().split('\n')[0] ?? '?'}=${i.placeholder ?? ''}`)));
      await closeAll(p);
    }
  });
  await step('D same type', async () => {
    await spa(p, '/registry/customers');
    const before = await rows(p);
    for (const typed of ['bakı  marketləri asc', 'Aaf Meyve MMC']) {
      await clearToasts(p);
      const { name, save } = await openNew(p, 'Yeni müştəri');
      await name.fill(typed);
      await save.click();
      await wait(p, 900);
      show(`D «${typed}»`, { toasts: await toasts(p), dialogs: await dialogs(p), rows: `${before} -> ${await rows(p)}` });
      await closeAll(p);
    }
    await spa(p, '/registry/suppliers');
    await clearToasts(p);
    const s = await openNew(p, 'Yeni təchizatçı');
    await s.name.fill('AGROKIMYA MMC');
    await s.save.click();
    await wait(p, 900);
    show('S «AGROKIMYA MMC»', { toasts: await toasts(p), dialogs: await dialogs(p) });
    await closeAll(p);
  });
  await step('X other type', async () => {
    for (const [path, button, typed] of [['/registry/customers', 'Yeni müştəri', 'agrokimya mmc'], ['/registry/landowners', 'Yeni torpaq sahibi', 'Bakı Marketləri ASC']]) {
      await spa(p, path);
      await clearToasts(p);
      const { name, save } = await openNew(p, button);
      await name.fill(typed);
      await save.click();
      await wait(p, 900);
      show(`X ${button} «${typed}»`, { toasts: await toasts(p), dialogs: await dialogs(p) });
      await closeAll(p);
    }
  });
  await step('R rename', async () => {
    await spa(p, '/registry/customers');
    for (const typed of ['fermer kooperativi', 'Yara Azerbaijan', 'Aaf Meyvə MMC']) {
      await clearToasts(p);
      if (width >= 768) await p.locator('main table').getByRole('button', { name: /: Aaf Meyvə MMC$/ }).click();
      else await p.locator('main ul > li').filter({ hasText: 'Aaf Meyvə MMC' }).getByRole('button', { name: 'Redaktə' }).click();
      await wait(p, 600);
      await top(p).getByLabel(/^Ad/).fill(typed);
      await top(p).getByRole('button', { name: 'Yadda saxla' }).click();
      await wait(p, 900);
      show(`R → «${typed}»`, { toasts: await toasts(p), dialogs: await dialogs(p) });
      await closeAll(p);
    }
  });
  await step('N double click', async () => {
    await spa(p, '/registry/customers');
    const before = await rows(p);
    let posts = 0;
    const count = (r) => { if (r.method() === 'POST' && /\/v1\/parties$/.test(r.url())) posts += 1; };
    p.on('request', count);
    const { name, save } = await openNew(p, 'Yeni müştəri');
    await name.fill('AU Yoxlama');
    await save.dblclick();
    await wait(p, 1200);
    p.off('request', count);
    show('N', { posts, rows: `${before} -> ${await rows(p)}`, dialogs: await dialogs(p) });
    await closeAll(p);
  });
  await step('T tara alış supplier quick add', async () => {
    await spa(p, '/materials');
    await p.getByRole('button', { name: 'Tara', exact: true }).click();
    await wait(p, 800);
    await p.getByRole('button', { name: 'Yeni tara qəbzi' }).click();
    await wait(p, 800);
    const receipt = p.getByRole('dialog', { name: 'Tara qəbzi' });
    await receipt.getByRole('combobox', { name: 'Qəbz növü' }).selectOption('alis');
    await wait(p, 500);
    await receipt.getByRole('combobox', { name: /^Təchizatçı/ }).first().click();
    await wait(p, 300);
    await receipt.getByRole('button', { name: /Yeni təchizatçı/ }).click();
    await wait(p, 700);
    await clearToasts(p);
    await top(p).getByLabel(/^Ad/).fill('box pak mmc');
    await top(p).getByRole('button', { name: 'Əlavə et' }).click();
    await wait(p, 1000);
    show('T after save', { toasts: await toasts(p), dialogs: await dialogs(p), supplier: await receipt.getByRole('combobox', { name: /^Təchizatçı/ }).first().inputValue() });
    await closeAll(p);
  });
  await step('W land wizard landowner quick add', async () => {
    await spa(p, '/orchards');
    await p.locator('main').getByRole('button', { name: /əlavə et$/ }).first().click();
    await wait(p, 900);
    const wizard = p.locator('[role=dialog]').first();
    await wizard.getByLabel(/^Torpaq statusu|^Mülkiyyət/).first().selectOption('LEASE').catch(async () => {
      const select = wizard.locator('select').filter({ has: p.locator('option[value="LEASE"]') }).first();
      await select.selectOption('LEASE');
    });
    await wait(p, 500);
    const owner = wizard.locator('select').filter({ has: p.locator('option', { hasText: 'Yeni torpaq sahibi' }) }).first();
    await owner.selectOption({ label: await owner.locator('option', { hasText: 'Yeni torpaq sahibi' }).first().innerText() });
    await wait(p, 700);
    await clearToasts(p);
    await top(p).getByLabel(/^Ad/).fill('quba belediyyesi');
    await top(p).getByRole('button', { name: 'Əlavə et' }).click();
    await wait(p, 1000);
    show('W after save', { toasts: await toasts(p), dialogs: await dialogs(p), owner: await owner.evaluate((s) => s.options[s.selectedIndex]?.text) });
    await closeAll(p);
  });
  show('alive', await p.evaluate(() => document.readyState));
} finally {
  await browser.close();
}
