// M6 Auth: login, forgot / sent, unknown e-mail, any password, role landing and nav per role, logout, reload, toast.
// Map: wiki/prototype/Auth Logic.md. Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/shell/auth.mjs [width]
// Prototype only (served at http://127.0.0.1:8090). Opens a new page per check; never resizes a page.
import { readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { PROTO_URL } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const seed = (() => {
  const path = process.env.SHOOMLA_OWNER_DATA;
  if (!path) return null;
  const data = JSON.parse(readFileSync(path, 'utf8'));
  return Object.fromEntries(Object.entries(data).filter(([k]) => k !== '_export').map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)]));
})();
const browser = await chromium.launch();

/** A new prototype page on the login screen (not logged in). */
async function loginPage() {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  if (seed) {
    await context.addInitScript((s) => {
      if (location.port !== '8090' || sessionStorage.getItem('__seeded')) return;
      for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v);
      sessionStorage.setItem('__seeded', '1');
    }, seed);
  }
  const p = await context.newPage();
  await p.goto(PROTO_URL);
  await p.waitForTimeout(1200);
  return p;
}
const toasts = (p) => p.evaluate(() => [...document.querySelectorAll('[role="alert"],[role="status"]')].map((t) => {
  const c = getComputedStyle(t); const r = t.getBoundingClientRect();
  return { text: t.innerText.replace(/\n/g, ' | '), x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), borderLeft: c.borderLeftColor, bg: c.backgroundColor };
}));
const navLabels = (p) => p.evaluate(() => [...document.querySelectorAll('.agri-nav')].map((n) => n.innerText.trim()).filter(Boolean));
const heading = (p) => p.evaluate(() => { const m = document.querySelector('main'); return m ? m.innerText.split('\n').slice(0, 2) : null; });
async function logout(p) {
  const out = p.locator('.agri-nav', { hasText: 'Çıxış' });
  if (!(await out.isVisible())) { await p.locator('header button').first().click(); await p.waitForTimeout(400); }
  await out.click(); await p.waitForTimeout(500);
}
/** Every non-empty screen line (the brand column is hidden at 390, shown at 1280). */
const formLines = async (p) => { const t = (await p.locator('body').innerText()).split('\n').map((x) => x.trim()).filter(Boolean); return t; };
async function signIn(p, email, pass) {
  const inputs = p.locator('input');
  await inputs.nth(0).fill(email);
  if (pass !== undefined) await inputs.nth(1).fill(pass);
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForTimeout(900);
}

try {
  // A1 login screen: texts, inputs, sizes.
  let p = await loginPage();
  show('A1 screen', await p.evaluate(() => {
    const vis = (e) => e && e.offsetParent !== null;
    const inp = [...document.querySelectorAll('input')].map((i) => ({ type: i.type || 'text', value: i.value, ph: i.placeholder, h: Math.round(i.getBoundingClientRect().height), fs: getComputedStyle(i).fontSize }));
    const btns = [...document.querySelectorAll('button')].filter(vis).map((b) => { const c = getComputedStyle(b); const r = b.getBoundingClientRect(); return [b.innerText.trim(), Math.round(r.width), Math.round(r.height), c.backgroundColor, c.color, c.fontSize, c.fontWeight, c.borderRadius]; });
    const root = document.querySelector('x-dc > div, body > div') || document.body;
    const cols = [...document.querySelectorAll('div')].filter((d) => getComputedStyle(d).backgroundImage.includes('linear-gradient(135deg')).map((d) => { const r = d.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), pad: getComputedStyle(d).padding }; });
    const form = [...document.querySelectorAll('div')].find((d) => d.style.maxWidth === '380px');
    const fr = form && form.getBoundingClientRect();
    return { text: document.body.innerText.split('\n').map((t) => t.trim()).filter(Boolean), inputs: inp, buttons: btns, brand: cols, form: fr && { x: Math.round(fr.x), y: Math.round(fr.y), w: Math.round(fr.width), h: Math.round(fr.height) }, rootH: Math.round(root.getBoundingClientRect().height) };
  }));
  // A2 language toggle on the login screen.
  const langBtn = p.getByRole('button', { name: /^(EN|AZ)$/ }).first();
  await langBtn.click(); await p.waitForTimeout(300);
  show('A2 after EN', { label: await langBtn.innerText(), title: (await p.locator('text=Daxil olun').count()) > 0 });
  await langBtn.click(); await p.waitForTimeout(200);
  // A3 forgot → sent → resend → back.
  await p.getByText('Parolu unutmusunuz?').click(); await p.waitForTimeout(300);
  show('A3 forgot', { text: (await p.locator('body').innerText()).split('\n').filter((t) => t.trim()).slice(0, 12), resetValue: await p.locator('input').first().inputValue() });
  await p.locator('input').first().fill('');
  await p.getByRole('button', { name: 'Bərpa linki göndər' }).click(); await p.waitForTimeout(300);
  show('A4 sent with empty e-mail', await formLines(p));
  await p.getByText('Yenidən göndər').click(); await p.waitForTimeout(300);
  show('A5 after Yenidən göndər', { screen: (await formLines(p)).filter((t) => /Parolu|Girişə|göndər/.test(t)), resetValue: await p.locator('input').first().inputValue() });
  await p.getByRole('button', { name: /Girişə qayıt/ }).first().click(); await p.waitForTimeout(300);
  // A6 unknown e-mail, empty e-mail, wrong password.
  // The toast stack lives inside the app shell (P:4014 is inside showApp P:163-6949): on the login screen it is not
  // rendered. A sign-in right after shows the queued toast while it still lives (6 s for an error).
  await signIn(p, 'yox@agroshefa.az');
  show('A6 unknown e-mail: toast on the login screen', await toasts(p));
  await signIn(p, '');
  await signIn(p, 'sahib@agroshefa.az');
  show('A7 toasts seen after the next sign-in (unknown, then empty e-mail)', await toasts(p));
  await logout(p);
  await signIn(p, 'SAHIB@agroshefa.az', 'yanlış');
  show('A8 upper-case e-mail + wrong password', { loggedIn: (await p.locator('header').count()) > 0, nav: await navLabels(p), head: await heading(p) });
  show('A8a phone nav drawer open right after sign-in', await p.locator('.agri-nav', { hasText: 'Çıxış' }).isVisible());
  show('A8b header user', await p.evaluate(() => { const h = document.querySelector('header'); return h ? h.innerText.split('\n').filter(Boolean) : null; }));
  // A9 logout → login screen, e-mail kept.
  await logout(p);
  show('A9 after logout', { login: (await p.getByRole('button', { name: 'Daxil ol' }).count()) > 0, email: await p.locator('input').first().inputValue(), pass: await p.locator('input').nth(1).inputValue() });
  // A10 reload while logged in → login screen.
  await signIn(p, 'sahib@agroshefa.az', 'demo1234');
  await p.reload(); await p.waitForTimeout(1200);
  show('A10 after reload', { login: (await p.getByRole('button', { name: 'Daxil ol' }).count()) > 0 });
  await p.context().close();

  // A11 each role: landing view, nav list, header user, farm switcher options, ro banner, primary button.
  for (const em of ['resad@agroshefa.az', 'aqronom@agroshefa.az', 'test@agroshefa.az', 'kamran@agroshefa.az', 'qa-baxis@qa.az']) {
    p = await loginPage();
    await signIn(p, em, 'x');
    await p.waitForTimeout(400);
    const row = { nav: await navLabels(p), head: await heading(p), toasts: await toasts(p) };
    row.header = await p.evaluate(() => { const h = document.querySelector('header'); return h ? h.innerText.split('\n').filter(Boolean) : null; });
    show(`A11 ${em}`, row);
    await p.context().close();
  }
  // A12 Mühasib on Reyestr (baxır): read-only banner, primary hidden.
  p = await loginPage();
  await signIn(p, 'test@agroshefa.az', 'x');
  if (width < 820) { await p.locator('header button').first().click(); await p.waitForTimeout(400); }
  await p.locator('.agri-nav', { hasText: 'Reyestr' }).click(); await p.waitForTimeout(700);
  show('A12 Mühasib Reyestr', await p.evaluate(() => {
    const m = document.querySelector('main'); const b = [...m.querySelectorAll('button')].filter((x) => x.offsetParent).map((x) => x.innerText.trim()).filter(Boolean).slice(0, 8);
    const ban = [...m.querySelectorAll('div')].find((d) => d.innerText.startsWith('Bu modulda rolunuz'));
    const c = ban && getComputedStyle(ban);
    return { lines: m.innerText.split('\n').slice(0, 4), buttons: b, banner: ban && { text: ban.innerText, bg: c.backgroundColor, border: c.borderTopColor, color: c.color, fs: c.fontSize, radius: c.borderRadius, pad: c.padding } };
  }));
  await p.context().close();

  // A13 frozen tenant (Super Admin «Dondurulub»): written into this test context's saPlatform.v1 only.
  p = await loginPage();
  await p.evaluate(() => { const P = JSON.parse(localStorage.getItem('saPlatform.v1') || '{}'); P.tov = { ...(P.tov || {}), real: { ...((P.tov || {}).real || {}), status: 'dondurulub', statusReason: 'ödəniş gecikib' } }; localStorage.setItem('saPlatform.v1', JSON.stringify(P)); });
  await p.reload(); await p.waitForTimeout(1200);
  show('A13a frozen card', await p.evaluate(() => { const c = [...document.querySelectorAll('div')].find((d) => d.innerText.startsWith('Hesabınız dondurulub') && d.children.length === 3); if (!c) return null; const s = getComputedStyle(c); return { text: c.innerText.split('\n'), bg: s.backgroundColor, border: s.borderTopColor, radius: s.borderRadius, pad: s.padding }; }));
  await p.getByRole('button', { name: 'Daxil ol' }).click(); await p.waitForTimeout(800);
  show('A13b sign-in while frozen', { stillLogin: (await p.getByRole('button', { name: 'Daxil ol' }).count()) > 0 });
  // A14 support session (Super Admin impersonation): a valid session id in sessionStorage + saPlatform.v1.session.
  await p.evaluate(() => { const P = JSON.parse(localStorage.getItem('saPlatform.v1') || '{}'); const now = Date.now(); P.session = { id: 'probe1', real: true, start: now, exp: now + 30 * 60000, adminName: 'Probe Admin', adminId: 'x', mode: 'A', tid: 't', tname: 'AgroŞəfa' }; localStorage.setItem('saPlatform.v1', JSON.stringify(P)); sessionStorage.setItem('saImpId', 'probe1'); });
  await p.reload(); await p.waitForTimeout(1500);
  show('A14 support banner', await p.evaluate(() => { const b = [...document.querySelectorAll('div')].find((d) => getComputedStyle(d).backgroundColor === 'rgb(120, 53, 15)'); const f = [...document.querySelectorAll('div')].find((d) => getComputedStyle(d).borderTopColor === 'rgb(245, 158, 11)' && getComputedStyle(d).position === 'fixed'); if (!b) return null; const r = b.getBoundingClientRect(); return { text: b.innerText.split('\n'), box: [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)], z: getComputedStyle(b).zIndex, frame: !!f, header: document.querySelector('header') && document.querySelector('header').innerText.split('\n').filter(Boolean) }; }));
  await p.getByRole('button', { name: '+15 dəq' }).click(); await p.waitForTimeout(500);
  show('A14b after +15 dəq', await p.evaluate(() => { const b = [...document.querySelectorAll('div')].find((d) => getComputedStyle(d).backgroundColor === 'rgb(120, 53, 15)'); return b && b.innerText.split('\n')[0]; }));
  await p.context().close();
} finally {
  await browser.close();
}
