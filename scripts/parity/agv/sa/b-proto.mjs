// AGV4-SA part B: live run of the prototype customer profile + its modals (owner data seeded), 1280 and 390.
// Usage: node scripts/parity/agv/sa/b-proto.mjs [1280|390]   (prototype served on :8090). Out: out/b-proto-<w>.json
import { SA_URL, chromium, measure, ownerStorage, save, stepper, wait } from './lib.mjs';

const seed = ownerStorage();

const toastText = (page) =>
  page.evaluate(() => {
    const el = [...document.querySelectorAll('div')].find((d) => {
      const cs = getComputedStyle(d);
      return cs.position === 'fixed' && cs.zIndex === '60';
    });
    return el ? el.innerText : null;
  });
const overlay = (page) =>
  page.evaluate(() => {
    const el = [...document.querySelectorAll('div')].find((d) => {
      const cs = getComputedStyle(d);
      return cs.position === 'fixed' && cs.zIndex === '50';
    });
    return el ? el.innerText : null;
  });
const mainText = (page) => page.evaluate(() => document.querySelector('main').innerText);
const btn = (page, name) => page.getByRole('button', { name, exact: true });
const tabNav = (page) => page.locator('nav', { has: page.getByRole('button', { name: 'Xülasə', exact: true }) });
const tab = async (page, label) => {
  await tabNav(page).getByRole('button', { name: label, exact: true }).click();
  await wait(350);
};
const headBtn = (page, label) => page.locator('main section').first().getByRole('button', { name: label, exact: true });
const MODAL = 'div[style*="max-width: 540px"], div[style*="max-width:540px"]';
const modalBox = (page) => page.locator(MODAL).first();
const closeX = async (page) => { await modalBox(page).locator('button').first().click(); await wait(250); };
const modalBtn = (page, label) => modalBox(page).getByRole('button', { name: label, exact: true });

async function openCustomers(page, mobile) {
  await page.locator(mobile ? 'main > nav button' : 'aside button').nth(1).click();
  await wait(400);
}
async function openTenant(page, mobile, name) {
  if ((await overlay(page)) !== null) await closeX(page);
  await openCustomers(page, mobile);
  await page.locator('main section button', { hasText: name }).first().click();
  await wait(500);
}

/** Head facts of the open profile: text, buttons, alert boxes with colours. */
const head = (page) =>
  page.evaluate(() => {
    const sec = document.querySelector('main section');
    const buttons = [...sec.querySelectorAll('button, span[style*="255, 251, 235"], span[style*="fffbeb"]')].map((b) => {
      const r = b.getBoundingClientRect();
      const cs = getComputedStyle(b);
      return { t: b.innerText.trim(), tag: b.tagName, w: Math.round(r.width), h: Math.round(r.height), x: Math.round(r.x), y: Math.round(r.y), color: cs.color, border: cs.borderColor };
    });
    const alerts = [...sec.children].filter((c) => c.querySelector('strong')).map((a) => ({ t: a.innerText, bg: getComputedStyle(a).backgroundColor, color: getComputedStyle(a).color }));
    const h1 = sec.querySelector('h1');
    const r = sec.getBoundingClientRect();
    return { text: sec.innerText, buttons, alerts, h1: h1 && { fs: getComputedStyle(h1).fontSize }, box: { x: Math.round(r.x), w: Math.round(r.width), h: Math.round(r.height) } };
  });
const tabBoxes = (page) =>
  page.evaluate(() => {
    const nav = [...document.querySelectorAll('nav')].find((n) => n.innerText.includes('Xülasə'));
    const r = nav.getBoundingClientRect();
    return {
      nav: { w: Math.round(r.width), scrollW: nav.scrollWidth, clientW: nav.clientWidth, overflowX: getComputedStyle(nav).overflowX },
      tabs: [...nav.querySelectorAll('button')].map((b) => { const q = b.getBoundingClientRect(); return { t: b.innerText, h: Math.round(q.height), w: Math.round(q.width), x: Math.round(q.x), color: getComputedStyle(b).color, bb: getComputedStyle(b).borderBottomColor }; }),
    };
  });
/** Rows of the open tab section(s) after the tab nav: layout of the first row children. */
const sectionLayout = (page) =>
  page.evaluate(() => {
    const nav = [...document.querySelectorAll('nav')].find((n) => n.innerText.includes('Xülasə'));
    const out = [];
    let el = nav.nextElementSibling;
    const all = [...document.querySelector('main').querySelectorAll('section, div[style*="grid-template-columns"]')].filter((s) => nav.compareDocumentPosition(s) & Node.DOCUMENT_POSITION_FOLLOWING);
    for (const s of all.slice(0, 4)) {
      const r = s.getBoundingClientRect();
      const row = s.querySelector('div[style*="border-top"]');
      const kids = row ? [...row.children].map((c) => { const q = c.getBoundingClientRect(); return { t: c.innerText.slice(0, 30), x: Math.round(q.x), y: Math.round(q.y), w: Math.round(q.width) }; }) : null;
      out.push({ tag: s.tagName, display: getComputedStyle(s).display, gtc: getComputedStyle(s).gridTemplateColumns, w: Math.round(r.width), h: Math.round(r.height), firstRow: kids });
    }
    void el;
    return { sections: out, doc: { scrollW: document.documentElement.scrollWidth, clientW: document.documentElement.clientWidth } };
  });

async function run(width, height) {
  const mobile = width <= 480;
  const r = { width };
  const step = stepper(r);
  const browser = await chromium.launch();
  try {
    const context = await browser.newContext({ viewport: { width, height } });
    await context.addInitScript((s) => {
      if (location.port !== '8090' || localStorage.getItem('__seeded')) return;
      for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v);
      localStorage.setItem('__seeded', '1');
    }, seed);
    const page = await context.newPage();
    page.setDefaultTimeout(8000);
    await page.goto(SA_URL);
    await wait(1800);

    // Real customer (owner data): every tab.
    await step('nav.real', () => openTenant(page, mobile, 'AgroŞəfa MMC'));
    await step('real.head', () => head(page));
    await step('real.back', () => btn(page, '‹ Müştərilər').evaluate((b) => { const q = b.getBoundingClientRect(); return { t: b.innerText, h: Math.round(q.height), color: getComputedStyle(b).color }; }));
    await step('real.tabs', () => tabBoxes(page));
    for (const [k, label] of [['sum', 'Xülasə'], ['farms', 'Bağlar'], ['users', 'İstifadəçilər'], ['act', 'Aktivlik'], ['lic', 'Lisenziya'], ['notes', 'Qeydlər'], ['hist', 'Platforma tarixçəsi']]) {
      await step(`real.tab.${k}`, async () => { await tab(page, label); return { text: (await mainText(page)).split('Platforma tarixçəsi').slice(1).join('Platforma tarixçəsi').slice(0, 2500), layout: await sectionLayout(page) }; });
    }
    // Licence modal on a real customer (limit read-only text).
    await step('real.licModal', async () => { await headBtn(page, 'Lisenziya').click(); await wait(300); const t = await overlay(page); await closeX(page); return t; });

    // Demo customers: heads with alerts of each tone.
    for (const name of ['Göyçay Nar Kooperativi', 'Zaqatala Bağ', 'Quba Meyvə Bağları', 'Qəbələ Fındıq MMC']) {
      await step(`head.${name}`, async () => { await openTenant(page, mobile, name); return head(page); });
    }
    // Quba (demo, 4 farms / 5): tabs text.
    await step('nav.quba', () => openTenant(page, mobile, 'Quba Meyvə Bağları'));
    for (const [k, label] of [['sum', 'Xülasə'], ['farms', 'Bağlar'], ['users', 'İstifadəçilər'], ['act', 'Aktivlik'], ['lic', 'Lisenziya'], ['notes', 'Qeydlər'], ['hist', 'Platforma tarixçəsi']]) {
      await step(`demo.tab.${k}`, async () => { await tab(page, label); return (await mainText(page)).split('Platforma tarixçəsi').slice(1).join('Platforma tarixçəsi').slice(0, 2000); });
    }

    // ---- Licence modal (demo Quba: farms 4, limit 5) ----
    const openLic = async () => { await headBtn(page, 'Lisenziya').click(); await wait(300); };
    await step('lic.open', async () => { await openLic(); return { text: await overlay(page), opts: await modalBox(page).locator('select option').allInnerTexts(), measure: await measure(page, { box: 'div[style*="max-width: 540px"]', select: 'div[style*="max-width: 540px"] select', date: 'div[style*="max-width: 540px"] input[type="date"]', ok: 'div[style*="max-width: 540px"]> div:last-child button:last-child' }) }; });
    await step('lic.escapeTyped', async () => { await modalBox(page).locator('input:not([type])').fill('abc'); await page.keyboard.press('Escape'); await wait(250); return { stillOpen: (await overlay(page)) !== null }; });
    await step('lic.outsideClick', async () => { await page.mouse.click(4, 4); await wait(250); return { stillOpen: (await overlay(page)) !== null, reason: await modalBox(page).locator('input:not([type])').inputValue().catch(() => null) }; });
    await step('lic.saveUnchangedEmptyReason', async () => { await modalBox(page).locator('input:not([type])').fill(''); await modalBtn(page, 'Yadda saxla').click(); await wait(250); return overlay(page); });
    await step('lic.saveUnchangedReason', async () => { await modalBox(page).locator('input:not([type])').fill('test səbəb'); await modalBtn(page, 'Yadda saxla').click(); await wait(250); return overlay(page); });
    await step('lic.reason4', async () => { await modalBox(page).locator('select').selectOption('pro'); await modalBox(page).locator('input:not([type])').fill('abcd'); await modalBtn(page, 'Yadda saxla').click(); await wait(250); return overlay(page); });
    await step('lic.limDecBelowFarms', async () => { await modalBtn(page, '−').click(); await modalBtn(page, '−').click(); await wait(150); const t1 = await overlay(page); await modalBox(page).locator('input:not([type])').fill('abcde'); await modalBtn(page, 'Yadda saxla').click(); await wait(250); return { afterDec: t1, err: await overlay(page) }; });
    await step('lic.limMin', async () => { for (let i = 0; i < 6; i++) await modalBtn(page, '−').click(); await wait(150); return overlay(page); });
    await step('lic.limMax', async () => { for (let i = 0; i < 100; i++) await modalBtn(page, '+').click(); await wait(150); return overlay(page); });
    await step('lic.expiryEmpty', async () => { await modalBox(page).locator('input[type="date"]').fill(''); await modalBtn(page, 'Yadda saxla').click(); await wait(250); return overlay(page); });
    await step('lic.closeX', async () => { await closeX(page); return { open: (await overlay(page)) !== null }; });
    await step('lic.reopenFresh', async () => { await openLic(); const t = await overlay(page); return t; });
    await step('lic.saveOk', async () => {
      await modalBox(page).locator('select').selectOption('pro');
      await modalBtn(page, '+').click();
      await modalBox(page).locator('input[type="date"]').fill('2027-12-31');
      await modalBox(page).locator('input:not([type])').fill('2 bağ əlavə ödənişi alındı');
      await modalBtn(page, 'Yadda saxla').dblclick();
      await wait(300);
      return { toast: await toastText(page), open: (await overlay(page)) !== null, head: (await head(page)).text };
    });
    await step('lic.tabAfter', async () => { await tab(page, 'Lisenziya'); return (await mainText(page)).split('Platforma tarixçəsi').slice(1).join('').slice(0, 1500); });
    await step('lic.histAfter', async () => { await tab(page, 'Platforma tarixçəsi'); return (await mainText(page)).split('Platforma tarixçəsi').slice(2).join('').slice(0, 1500); });

    // ---- Status modal (Quba) ----
    await step('status.open', async () => { await headBtn(page, 'Dondur').click(); await wait(300); return { text: await overlay(page), measure: await measure(page, { box: 'div[style*="max-width: 540px"]', ok: 'div[style*="max-width: 540px"]> div:last-child button:last-child' }) }; });
    await step('status.empty', async () => { await modalBtn(page, 'Dondur').click(); await wait(250); return overlay(page); });
    await step('status.spaces', async () => { await modalBox(page).locator('input').fill('    '); await modalBtn(page, 'Dondur').click(); await wait(250); return overlay(page); });
    await step('status.escapeOutside', async () => { await modalBox(page).locator('input').fill('abc'); await page.keyboard.press('Escape'); await page.mouse.click(4, 4); await wait(250); return { stillOpen: (await overlay(page)) !== null }; });
    await step('status.ok', async () => { await modalBox(page).locator('input').fill('2 aydır ödəniş yoxdur'); await modalBtn(page, 'Dondur').dblclick(); await wait(300); return { toast: await toastText(page), head: await head(page) }; });
    await step('status.activateOpen', async () => { await headBtn(page, 'Aktivləşdir').click(); await wait(300); return overlay(page); });
    await step('status.activateOk', async () => { await modalBox(page).locator('input').fill('ödəniş alındı'); await modalBtn(page, 'Aktivləşdir').click(); await wait(300); return { toast: await toastText(page), head: (await head(page)).text }; });

    // ---- Notes (Quba) ----
    await step('nav.notes', () => tab(page, 'Qeydlər'));
    await step('notes.layout', () => measure(page, { textarea: 'main textarea', add: 'main textarea + button' }));
    await step('notes.empty', async () => { await btn(page, 'Qeyd əlavə et').click(); await wait(250); return toastText(page); });
    await step('notes.two', async () => { await page.locator('main textarea').fill('ab'); await btn(page, 'Qeyd əlavə et').click(); await wait(250); return { toast: await toastText(page), kept: await page.locator('main textarea').inputValue() }; });
    await step('notes.multiline', async () => {
      await page.locator('main textarea').fill('Birinci sətir\nİkinci sətir');
      await btn(page, 'Qeyd əlavə et').dblclick();
      await wait(300);
      const ws = await page.evaluate(() => { const s = [...document.querySelectorAll('main span')].find((x) => x.innerText.includes('Birinci sətir')); return s ? { ws: getComputedStyle(s).whiteSpace, h: Math.round(s.getBoundingClientRect().height), text: s.innerText } : null; });
      return { toast: await toastText(page), textarea: await page.locator('main textarea').inputValue(), note: ws, main: (await mainText(page)).split('Platforma tarixçəsi').slice(1).join('').slice(0, 800) };
    });
    await step('notes.typedThenTab', async () => { await page.locator('main textarea').fill('yarımçıq'); await tab(page, 'Xülasə'); await tab(page, 'Qeydlər'); return page.locator('main textarea').inputValue(); });

    // ---- Entry modal (Quba) ----
    const openImp = async () => { await headBtn(page, 'Profilə daxil ol').click(); await wait(300); };
    await step('imp.open', async () => { await openImp(); return { text: await overlay(page), measure: await measure(page, { box: 'div[style*="max-width: 540px"]', cards: 'div[style*="max-width: 540px"] div[style*="minmax(200px"]', textarea: 'div[style*="max-width: 540px"] textarea' }), cards: await modalBox(page).locator('div[style*="minmax(200px"] > button').evaluateAll((bs) => bs.map((b) => { const q = b.getBoundingClientRect(); return { t: b.innerText.slice(0, 30), x: Math.round(q.x), y: Math.round(q.y), w: Math.round(q.width), h: Math.round(q.height), border: getComputedStyle(b).borderColor }; })) }; });
    await step('imp.emptyA', async () => { await modalBtn(page, 'Sessiyanı başlat').click(); await wait(250); return overlay(page); });
    await step('imp.nineChars', async () => { await modalBox(page).locator('textarea').fill('123456789'); await modalBtn(page, 'Sessiyanı başlat').click(); await wait(250); return overlay(page); });
    await step('imp.spaces10', async () => { await modalBox(page).locator('textarea').fill('  abc      '); await modalBtn(page, 'Sessiyanı başlat').click(); await wait(250); return overlay(page); });
    await step('imp.pickB', async () => { await modalBox(page).locator('div[style*="minmax(200px"] > button').nth(1).click(); await wait(250); return { text: await overlay(page), textarea: await modalBox(page).locator('textarea').count() }; });
    await step('imp.pickAagainKeepsReason', async () => { await modalBox(page).locator('div[style*="minmax(200px"] > button').nth(0).click(); await wait(250); return modalBox(page).locator('textarea').inputValue(); });
    await step('imp.escapeOutside', async () => { await page.keyboard.press('Escape'); await page.mouse.click(4, 4); await wait(250); return { stillOpen: (await overlay(page)) !== null }; });
    await step('imp.okA', async () => {
      await modalBox(page).locator('textarea').fill('müştəri zəng etdi — satış hesabatı');
      await modalBtn(page, 'Sessiyanı başlat').dblclick();
      await wait(400);
      return { toast: await toastText(page), head: await head(page), open: (await overlay(page)) !== null };
    });
    await step('imp.otherTenantHead', async () => { await openTenant(page, mobile, 'Qəbələ Fındıq MMC'); const h = await head(page); await headBtn(page, 'Profilə daxil ol').click(); await wait(300); return { head: h.text, buttons: h.buttons.map((b) => b.t), toast: await toastText(page), modalOpen: (await overlay(page)) !== null }; });
    await step('imp.histAfterSession', async () => { await openTenant(page, mobile, 'Quba Meyvə Bağları'); await tab(page, 'Platforma tarixçəsi'); return (await mainText(page)).split('Platforma tarixçəsi').slice(2).join('').slice(0, 1800); });
    await step('imp.endFromBanner', async () => { await btn(page, 'Sessiyanı bitir').click(); await wait(400); return { toast: await toastText(page), head: (await head(page)).buttons.map((b) => b.t) }; });
    await step('imp.histAfterEnd', async () => { await tab(page, 'Platforma tarixçəsi'); return (await mainText(page)).split('Platforma tarixçəsi').slice(2).join('').slice(0, 1800); });
    await step('imp.okB', async () => { await openImp(); await modalBox(page).locator('div[style*="minmax(200px"] > button').nth(1).click(); await modalBtn(page, 'Sessiyanı başlat').click(); await wait(400); const t = await toastText(page); await btn(page, 'Sessiyanı bitir').click(); await wait(300); return t; });

    // Back link and profile tab memory when re-opened.
    await step('back.toList', async () => { await tab(page, 'Bağlar'); await btn(page, '‹ Müştərilər').click(); await wait(300); const h = await page.evaluate(() => document.querySelector('main h1')?.innerText); await page.locator('main section button', { hasText: 'Quba Meyvə Bağları' }).first().click(); await wait(400); const sel = await tabBoxes(page); return { list: h, reopenedTab: sel.tabs.find((x) => x.bb !== 'rgba(0, 0, 0, 0)' && x.bb !== 'rgb(0, 0, 0)')?.t ?? sel.tabs.map((x) => x.t + ':' + x.bb) }; });

    // Empty states: Göyçay (demo) notes / licence history / platform history before any change.
    await step('nav.goycay', () => openTenant(page, mobile, 'Göyçay Nar Kooperativi'));
    await step('empty.lic', async () => { await tab(page, 'Lisenziya'); return (await mainText(page)).split('Lisenziya tarixçəsi')[1]?.slice(0, 200); });
    await step('empty.notes', async () => { await tab(page, 'Qeydlər'); return (await mainText(page)).slice(-200); });
    await step('empty.hist', async () => { await tab(page, 'Platforma tarixçəsi'); return (await mainText(page)).slice(-300); });
    await context.close();
  } finally {
    await browser.close();
  }
  return r;
}

const arg = process.argv[2];
const widths = arg ? [Number(arg)] : [1280, 390];
for (const w of widths) {
  const res = await run(w, w <= 480 ? 844 : 900);
  console.log('saved', save(`b-proto-${w}.json`, res));
}
