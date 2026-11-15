// Gate RP round 2 (app side): the round 1 fixes and the controls that read the changed data or helper.
// - G-11: create / status switch / rename / delete on Quba, each followed by «Bütün bağlar» within the 30 s stale time
//   (the merged list must show the write at once; GET /v1/parties without farmId counted).
// - G-14: the party created last comes last in «Bütün bağlar».
// - G-7 neighbour: the deactivate ConfirmDialog (default `dismissible`) still closes on Escape and an outside click.
// - G-12: inactive Fermer Kooperativi (pty-c-05, Quba) dimming: actionable list vs «Bütün bağlar» vs a read-only role.
// - G-15: header buttons in one orchard and in «Bütün bağlar» per role.
// - G-4 / G-10: the English related-count and delete-warn texts.
// Usage: node scripts/parity/gate-registry-parties-rp/r2.mjs [width] [part: writes|dim|roles|en]
import { chromium, log, openApp, settle } from './lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'writes';
const phone = width < 820;
const browser = await chromium.launch();
const LIST = phone ? 'main ul li' : 'main table tbody tr';

const dialogs = (p) => p.locator('[role="dialog"], [role="alertdialog"]').count();
const rows = (p) =>
  p.evaluate(
    (phone) =>
      phone
        ? [...document.querySelectorAll('main ul li')].map((li) => `${li.innerText.replace(/\n/g, ' / ')} | op ${getComputedStyle(li).opacity}`)
        : [...document.querySelectorAll('main table tbody tr')].map(
            (r) => `${r.cells[0]?.innerText.trim()} | op ${getComputedStyle(r).opacity}`,
          ),
    phone,
  );
const headButtons = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('main header button, main h1 ~ * button, main button')]
      .filter((b) => b.offsetParent && /İmport|İxrac|Yeni|Import|Export/.test(b.innerText))
      .map((b) => `${b.innerText.trim()}${b.disabled ? ' (disabled)' : ''}`),
  );
const banners = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('main div')]
      .filter((d) => /^(Bütün bağlar — yalnız baxış|Bu modulda rolunuz)/.test(d.innerText.trim()) && getComputedStyle(d).borderTopWidth === '1px')
      .map((d) => d.innerText.trim().slice(0, 40)),
  );

async function pickFarm(p, name) {
  await p.getByRole('button', { name: /Bağı|Bağ|bağlar/ }).first().click();
  const option = p.getByText(name, { exact: true }).last();
  if (!(await option.isVisible().catch(() => false))) {
    await p.keyboard.press('Escape');
    return false;
  }
  await option.click();
  await settle(p);
  return true;
}
async function waitList(p) {
  await p.locator(`${LIST}:visible, main :text("yoxdur"):visible`).first().waitFor();
  await settle(p);
}
async function openRow(p, name) {
  const target = phone
    ? p.locator('main ul li button.text-start', { hasText: name }).first()
    : p.locator('main table tbody tr', { hasText: name }).first().getByRole('button').first();
  await target.click();
  await p.getByRole('dialog').waitFor();
  await settle(p);
}
async function closeAll(p) {
  for (let i = 0; i < 3 && (await dialogs(p)); i += 1) {
    const cancel = p.getByRole('button', { name: /^(Ləğv et|Bağla|Cancel|Close)$/ }).last();
    if (await cancel.isVisible().catch(() => false)) await cancel.click();
    else await p.keyboard.press('Escape');
    await settle(p);
  }
}

try {
  if (part === 'writes') {
    const p = await openApp(browser, '/registry/customers', width);
    let allReads = 0;
    p.on('request', (r) => {
      if (r.method() === 'GET' && /\/v1\/parties\?/.test(r.url()) && !new URL(r.url()).searchParams.get('farmId')) allReads += 1;
    });
    await waitList(p);
    const t0 = Date.now();
    const toAll = async (tag) => {
      const before = allReads;
      await pickFarm(p, 'Bütün bağlar');
      await waitList(p);
      const r = await rows(p);
      log(`${tag} (+${Math.round((Date.now() - t0) / 1000)} s, all-farm GETs +${allReads - before})`, r.filter((x) => /R2 |Fermer Koop/.test(x)).concat([`last: ${r.at(-1)}`, `count ${r.length}`]));
      await pickFarm(p, 'Quba Bağı');
      await waitList(p);
    };
    await pickFarm(p, 'Bütün bağlar');
    await waitList(p);
    log('A primed rows', (await rows(p)).length);
    await pickFarm(p, 'Quba Bağı');
    await waitList(p);
    // create
    await p.getByRole('button', { name: 'Yeni müştəri' }).click();
    await p.getByRole('dialog').waitFor();
    await p.getByRole('dialog').getByLabel(/^Ad/).fill('R2 Quba Alıcı');
    await p.getByRole('dialog').getByRole('button', { name: 'Əlavə et' }).click();
    await p.waitForFunction(() => !document.querySelector('[role="dialog"]'));
    await settle(p);
    await toAll('G-11 after create');
    // status switch off: the deactivate confirm (default dismissible) - Escape, outside click, then confirm
    const sw = p.getByRole('switch', { name: 'R2 Quba Alıcı — aktivlik' });
    await sw.click();
    await p.getByRole('dialog').waitFor();
    await settle(p);
    log('deactivate confirm title', await p.getByRole('dialog').locator('h2').first().innerText());
    await p.keyboard.press('Escape');
    await settle(p);
    log('deactivate confirm after Escape: dialogs', await dialogs(p));
    await sw.click();
    await p.getByRole('dialog').waitFor();
    await settle(p);
    await p.mouse.click(5, 5);
    await settle(p);
    log('deactivate confirm after outside click: dialogs', await dialogs(p));
    await sw.click();
    await p.getByRole('dialog').waitFor();
    await settle(p);
    await p.getByRole('dialog').getByRole('button', { name: 'Deaktiv et' }).click();
    await p.waitForFunction(() => !document.querySelector('[role="dialog"]'));
    await settle(p);
    log('Quba row after deactivate', (await rows(p)).filter((x) => x.includes('R2 ')));
    await toAll('G-11 after status off');
    // switch back on (one click)
    await p.getByRole('switch', { name: 'R2 Quba Alıcı — aktivlik' }).click();
    await settle(p);
    await toAll('G-11 after status on');
    // rename through the detail «Redaktə et»
    await openRow(p, 'R2 Quba Alıcı');
    await p.getByRole('dialog').getByRole('button', { name: /^Redaktə et$/ }).click();
    await p.getByRole('dialog').getByLabel(/^Ad/).waitFor();
    await p.getByRole('dialog').getByLabel(/^Ad/).fill('R2 Quba Alıcı 2');
    await p.getByRole('dialog').getByRole('button', { name: /Yadda saxla/ }).click();
    await p.waitForFunction(() => !document.querySelector('[role="dialog"]'));
    await settle(p);
    await toAll('G-11 after rename');
    // delete (free) through the detail «Sil»; G-7 on this dialog: Escape, outside click, «Ləğv et»
    await openRow(p, 'R2 Quba Alıcı 2');
    await p.getByRole('dialog').getByRole('button', { name: /^Sil$/ }).click();
    await p.getByText('Silinsin?').waitFor();
    await settle(p);
    await p.keyboard.press('Escape');
    await settle(p);
    log('G-7 Silinsin? after Escape: dialogs', await dialogs(p));
    await p.mouse.click(5, 5);
    await settle(p);
    log('G-7 Silinsin? after outside click: dialogs', await dialogs(p));
    await p.getByRole('dialog').getByRole('button', { name: 'Ləğv et' }).click();
    await settle(p);
    log('G-7 Silinsin? after «Ləğv et»: dialogs', await dialogs(p));
    await openRow(p, 'R2 Quba Alıcı 2');
    await p.getByRole('dialog').getByRole('button', { name: /^Sil$/ }).click();
    await p.getByText('Silinsin?').waitFor();
    const confirm = p.getByRole('dialog').getByRole('button', { name: /^Sil$/ });
    await p.waitForFunction(() => [...document.querySelectorAll('[role="dialog"] button')].some((b) => b.innerText.trim() === 'Sil' && !b.disabled));
    await confirm.click();
    await p.waitForFunction(() => !document.querySelector('[role="dialog"]'));
    await settle(p);
    await toAll('G-11 after delete');
    // G-14: a new party on Şamaxı after one on Quba comes last
    await p.getByRole('button', { name: 'Yeni müştəri' }).click();
    await p.getByRole('dialog').getByLabel(/^Ad/).fill('R2 Quba sonra');
    await p.getByRole('dialog').getByRole('button', { name: 'Əlavə et' }).click();
    await p.waitForFunction(() => !document.querySelector('[role="dialog"]'));
    await settle(p);
    await pickFarm(p, 'Şamaxı Bağı');
    await waitList(p);
    await p.getByRole('button', { name: 'Yeni müştəri' }).click();
    await p.getByRole('dialog').getByLabel(/^Ad/).fill('R2 Şamaxı ən son');
    await p.getByRole('dialog').getByRole('button', { name: 'Əlavə et' }).click();
    await p.waitForFunction(() => !document.querySelector('[role="dialog"]'));
    await settle(p);
    await pickFarm(p, 'Bütün bağlar');
    await waitList(p);
    log('G-14 «Bütün bağlar» last three', (await rows(p)).slice(-3));
  }

  if (part === 'dim') {
    for (const email of ['sahib@shoomla.az', 'baxis@shoomla.az', 'muhasib@shoomla.az']) {
      const p = await openApp(browser, '/registry/customers', width, email);
      await waitList(p);
      await pickFarm(p, 'Quba Bağı');
      await waitList(p);
      log(`G-12 ${email} Quba Fermer Kooperativi`, (await rows(p)).filter((x) => x.includes('Fermer Koop')));
      if (await pickFarm(p, 'Bütün bağlar')) {
        await waitList(p);
        log(`G-12 ${email} «Bütün bağlar» Fermer Kooperativi`, (await rows(p)).filter((x) => x.includes('Fermer Koop')));
      }
      await p.context().close();
    }
  }

  if (part === 'roles') {
    for (const email of ['sahib@', 'muhasib@', 'menecer@', 'baxis@', 'teskilat@', 'bos@', 'sezonbaxis@'].map((e) => `${e}shoomla.az`)) {
      const p = await openApp(browser, '/registry/customers', width, email);
      await p.locator('main h1').first().waitFor();
      await settle(p);
      log(`G-15 ${email} first orchard head`, { buttons: await headButtons(p), banners: await banners(p) });
      if (await pickFarm(p, 'Bütün bağlar')) {
        await waitList(p);
        log(`G-15 ${email} «Bütün bağlar» head`, { buttons: await headButtons(p), banners: await banners(p), rows: (await rows(p)).length });
      } else log(`G-15 ${email}`, 'no «Bütün bağlar» option');
      await p.context().close();
    }
  }

  if (part === 'en') {
    const context = await browser.newContext({ viewport: { width, height: 900 } });
    await context.addInitScript(() => {
      localStorage.setItem('shoomla.language', JSON.stringify({ state: { language: 'en' }, version: 1 }));
    });
    await context.addInitScript(`window.__st = ${(await import('./lib.mjs')).styleOf.toString()}`);
    const p = await context.newPage();
    await p.goto('http://localhost:5173/registry/customers');
    await p.locator('input[type="email"], input[autocomplete="username"], input').first().fill('sahib@shoomla.az');
    await p.locator('input[type="password"]').fill('demo1234');
    await p.locator('button[type="submit"]').click();
    await p.waitForLoadState('networkidle');
    await waitList(p);
    log('EN lang', await p.evaluate(() => document.documentElement.lang));
    for (const name of ['Aaf Meyvə MMC', 'Fermer Kooperativi']) {
      await openRow(p, name);
      const text = await p.getByRole('dialog').innerText();
      log(`EN detail ${name}`, text.split('\n').filter((l) => /record|none|Sales|credit|Payments/i.test(l)));
      await p.getByRole('dialog').getByRole('button', { name: /^Delete$/ }).click();
      await p.waitForFunction(() => document.querySelector('[role="dialog"]')?.innerText.match(/Linked|No record|Open balance|not used|free/i));
      await settle(p);
      const del = await p.evaluate(() => {
        const d = document.querySelector('[role="dialog"]');
        const box = [...d.querySelectorAll('div')].find((e) => getComputedStyle(e).borderTopWidth === '1px' && /Linked|Open balance/.test(e.innerText));
        return { text: d.innerText.split('\n').filter((l) => /Linked|Open balance|used/.test(l)), box: box && window.__st(box), line: box && getComputedStyle(box).lineHeight };
      });
      log(`EN delete ${name}`, del);
      await closeAll(p);
    }
  }
} catch (error) {
  console.error('FAILED', error);
  process.exitCode = 1;
} finally {
  await browser.close();
}
