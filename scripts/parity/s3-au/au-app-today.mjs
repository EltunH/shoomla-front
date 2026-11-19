// S3 group AU step 1: the app's current state (read only) of every AU row on http://localhost:5173 (MSW mock), Sahib on
// Quba Bağı unless named: which part of a party row / card opens the detail (AR-07, AR-08), the party form gate, phone
// filter, placeholders, duplicate and clash answers (AR-12 .. AR-15: refused by the mock, nothing is created), the farm
// switcher rows (AR-19, AR-01), the forgot flow (AR-25) and the sign-in refusals (AR-26: a refused sign-in writes
// nothing), the header search (AR-17). Dialogs are opened and closed only.
// Usage: node scripts/parity/s3-au/au-app-today.mjs [width]
import { chromium, openApp, APP_URL } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const phone = width < 768;
const browser = await chromium.launch();
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const wait = (p, ms = 500) => p.waitForTimeout(ms);
const step = async (tag, fn) => { try { await fn(); } catch (e) { show(`${tag} FAILED`, String(e).split('\n')[0]); } };
const go = async (p, path) => { await p.goto(APP_URL + path); await p.waitForLoadState('networkidle'); await wait(p, 900); };
const dialog = (p) => p.evaluate(() => {
  const d = [...document.querySelectorAll('[role=dialog]')].at(-1);
  if (!d) return null;
  const r = d.getBoundingClientRect();
  return {
    box: `${Math.round(r.width)}x${Math.round(r.height)}`,
    text: d.innerText.split('\n').map((t) => t.trim()).filter(Boolean),
    inputs: [...d.querySelectorAll('input, textarea, select')].map((i) => `${i.tagName.toLowerCase()}:${i.type || ''}=${i.value}|ph=${i.placeholder || ''}|max=${i.maxLength}`),
  };
});
const toasts = (p) => p.evaluate(() => [...document.querySelectorAll('[data-sonner-toast], [role=status], [role=alert]')].map((t) => t.innerText.trim().replace(/\n/g, ' ')).filter(Boolean));
const closeDialog = async (p) => { await p.keyboard.press('Escape'); await wait(p, 300); if (await dialog(p)) { await p.keyboard.press('Escape'); await wait(p, 300); } };
const head = async (p) => (await p.locator('main').innerText()).split('\n').map((t) => t.trim()).filter(Boolean).slice(0, 2).join(' / ');
async function clickAt(p, locator, fx, fy) {
  const b = await locator.boundingBox();
  if (!b) return 'no box';
  await p.mouse.click(b.x + b.width * fx, b.y + b.height * fy);
  await wait(p, 500);
  return `${Math.round(b.width)}x${Math.round(b.height)}`;
}

async function signedOut(width) {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  const p = await context.newPage();
  await p.goto(`${APP_URL}/login`); await wait(p, 800);
  return p;
}

try {
  const p = await openApp(browser, '/', width);

  await step('T parties rows / cards', async () => {
    await go(p, '/registry/customers');
    if (!phone) {
      const row = p.locator('main table tbody tr').first();
      show('T row 1 cells', await row.evaluate((r) => [...r.cells].map((c) => `${c.innerText.trim().slice(0, 30)}|cursor ${getComputedStyle(c).cursor}`)));
      const n = await row.locator('td').count();
      for (let i = 0; i < n; i += 1) {
        const td = row.locator('td').nth(i);
        const label = (await td.innerText()).trim().slice(0, 24);
        const box = await clickAt(p, td, i === 2 ? 0.97 : 0.9, 0.15);
        show(`T click cell ${i} «${label}» ${box}`, { dialog: (await dialog(p))?.text.slice(0, 2) ?? null, head: await head(p) });
        if (await dialog(p)) await closeDialog(p);
        if (!p.url().includes('/registry/customers')) await go(p, '/registry/customers');
      }
      await row.locator('td').first().locator('button').click(); await wait(p, 500);
      show('T click the name text itself', { dialog: (await dialog(p))?.text.slice(0, 2) ?? null });
      await closeDialog(p);
    } else {
      const card = p.locator('main ul > li').first();
      show('C card', (await card.innerText()).split('\n'));
      for (const [tag, fx, fy] of [['name', 0.1, 0.12], ['sub line', 0.3, 0.35], ['balance (right)', 0.93, 0.15], ['status badge', 0.08, 0.8], ['empty middle of the bottom row', 0.55, 0.8]]) {
        const box = await clickAt(p, card, fx, fy);
        show(`C click ${tag} ${box}`, { dialog: (await dialog(p))?.text.slice(0, 2) ?? null, head: await head(p) });
        if (await dialog(p)) await closeDialog(p);
        if (!p.url().includes('/registry/customers')) await go(p, '/registry/customers');
      }
    }
  });

  await step('F form', async () => {
    for (const [seg, btn] of [['customers', 'Yeni müştəri'], ['suppliers', 'Yeni təchizatçı'], ['landowners', 'Yeni torpaq sahibi']]) {
      await go(p, `/registry/${seg}`);
      await p.locator('main button', { hasText: btn }).first().click(); await wait(p, 500);
      show(`F ${seg} open`, await dialog(p));
      if (seg === 'customers') {
        const name = p.locator('[role=dialog] input').first();
        const save = p.locator('[role=dialog] button', { hasText: /^Əlavə et$/ });
        for (const v of ['', 'a', '  a  ', 'ab']) { await name.fill(v); await wait(p, 150); show(`G name «${v}» save disabled`, await save.isDisabled()); }
        await name.fill('a'); await save.click(); await wait(p, 500);
        show('G submit at «a»', { dialog: (await dialog(p))?.text.filter((t) => /simvol|Ad|xəta/i.test(t)), toasts: await toasts(p) });
        const tel = p.locator('[role=dialog] input[type=tel]');
        for (const v of ['+994 (50) abc-12 x34', '050.123.45.67']) { await tel.fill(v); await wait(p, 150); show(`H phone «${v}»`, await tel.inputValue()); }
        await name.fill('Yoxlama'); await tel.fill('+994 abc'); await save.click(); await wait(p, 600);
        show('H submit with letters', { errors: (await dialog(p))?.text.filter((t) => /Telefon|rəqəm/.test(t)), toasts: await toasts(p) });
        await tel.fill('');
        await name.fill('bakı  marketləri asc'); await save.click(); await wait(p, 800);
        show('D duplicate «bakı  marketləri asc»', { open: Boolean(await dialog(p)), errors: (await dialog(p))?.text.filter((t) => /artıq|var/.test(t)), toasts: await toasts(p) });
        await name.fill('agrokimya mmc'); await save.click(); await wait(p, 800);
        show('X cross-type «agrokimya mmc» (a supplier)', { open: Boolean(await dialog(p)), errors: (await dialog(p))?.text.filter((t) => /artıq|var/.test(t)), toasts: await toasts(p) });
        await p.keyboard.press('Escape'); await wait(p, 300);
        show('E after Escape open', Boolean(await dialog(p)));
      }
      await closeDialog(p);
    }
  });

  await step('S switcher', async () => {
    await go(p, '/');
    const btn = p.locator('header button[aria-label^="Bağ seçimi"]');
    show('S button', await btn.evaluate((b) => { const r = b.getBoundingClientRect(); return `${b.innerText.trim()} ${Math.round(r.width)}x${Math.round(r.height)}`; }));
    await btn.click(); await wait(p, 400);
    show('S menu', await p.evaluate(() => {
      const m = document.querySelector('[role=menu]');
      if (!m) return null;
      const r = m.getBoundingClientRect();
      return { box: `${Math.round(r.width)}x${Math.round(r.height)} at y ${Math.round(r.y)}`, rows: [...m.querySelectorAll('[role=menuitemradio], [role=menuitem]')].map((i) => { const ir = i.getBoundingClientRect(); return `${i.innerText.replace(/\n/g, ' | ')} :: ${Math.round(ir.height)}h checked ${i.getAttribute('aria-checked')} bg ${getComputedStyle(i).backgroundColor}`; }) };
    }));
    await p.keyboard.press('Escape'); await wait(p, 300);
    show('S after Escape open', Boolean(await p.$('[role=menu]')));
  });

  await step('Q search', async () => {
    show('Q search box', await p.evaluate(() => { const i = document.querySelector('header input[type=search]'); if (!i || !i.offsetParent) return 'hidden or absent'; return `${i.placeholder} | disabled ${i.disabled} | wrapper title ${i.closest('[title]')?.getAttribute('title') ?? ''}`; }));
  });
  await p.context().close();

  await step('R Operator switcher', async () => {
    const q = await openApp(browser, '/', width, 900, 'operator@shoomla.az');
    await q.locator('header button[aria-label^="Bağ seçimi"]').click(); await wait(q, 400);
    show('R Operator menu', await q.evaluate(() => [...document.querySelectorAll('[role=menuitemradio], [role=menuitem]')].map((i) => i.innerText.replace(/\n/g, ' | '))));
    await q.context().close();
  });

  await step('P forgot', async () => {
    const q = await signedOut(width);
    await q.getByLabel('E-poçt').fill('menecer@shoomla.az');
    await q.getByRole('link', { name: 'Parolu unutmusunuz?' }).click(); await wait(q, 600);
    show('P forgot after login e-mail', { url: q.url().replace(APP_URL, ''), value: await q.getByLabel('E-poçt').inputValue(), placeholder: await q.getByLabel('E-poçt').getAttribute('placeholder') });
    await q.getByRole('button', { name: 'Bərpa linki göndər' }).click(); await wait(q, 500);
    show('P send empty', (await q.locator('body').innerText()).split('\n').filter((t) => /düzgün|E-poçt|məcburi/i.test(t)));
    await q.getByLabel('E-poçt').fill('menecer@shoomla.az');
    await q.getByRole('button', { name: 'Bərpa linki göndər' }).click(); await wait(q, 800);
    show('P sent', (await q.locator('body').innerText()).split('\n').map((t) => t.trim()).filter((t) => /göndərildi|Yenidən|Girişə/.test(t)));
    await q.getByRole('button', { name: 'Yenidən göndər' }).click(); await wait(q, 800);
    show('P «Yenidən göndər»', { url: q.url().replace(APP_URL, ''), lines: (await q.locator('body').innerText()).split('\n').map((t) => t.trim()).filter((t) => /göndərildi|Yenidən|Parolu bərpa/.test(t)) });
    await q.context().close();
  });

  for (const [tag, email, password] of [
    ['unknown e-mail', 'yox@shoomla.az', 'demo1234'],
    ['wrong password', 'menecer@shoomla.az', 'yanlis123'],
    ['deactivated sebuhi@ (right password)', 'sebuhi@shoomla.az', 'demo1234'],
    ['locked elsen@ (right password)', 'elsen@shoomla.az', 'demo1234'],
    ['invite pending aysel@', 'aysel@shoomla.az', 'demo1234'],
  ]) {
    await step(`L ${tag}`, async () => {
      const q = await signedOut(width);
      await q.getByLabel('E-poçt').fill(email);
      await q.getByLabel('Parol').fill(password);
      await q.getByRole('button', { name: 'Daxil ol' }).click(); await wait(q, 900);
      show(`L ${tag}`, { url: q.url().replace(APP_URL, ''), callout: (await q.locator('body').innerText()).split('\n').filter((t) => /yanlış|deaktiv|kilid|dondur|tapılmadı/i.test(t)), toasts: await toasts(q) });
      await q.context().close();
    });
  }
} catch (e) {
  console.log('ERR', String(e).slice(0, 600));
}
await browser.close();
