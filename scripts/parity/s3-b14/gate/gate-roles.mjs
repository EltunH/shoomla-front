// Gate S3 B14a round 1: app sort finder across in-app navigation (detail and back, another module and back), sign-out,
// and every role. Read-only. Write the output outside the repo while it runs.
// Usage: node gate-roles.mjs [width]
import { chromium, openApp } from 'file:///C:/Users/user/Desktop/Shoomla%20Front/scripts/parity/a3-pl/gate/h.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const browser = await chromium.launch();
const pause = (p, ms = 500) => p.waitForTimeout(ms);
const state = (p) => p.evaluate(() => {
  const txt = (e) => (e?.innerText ?? '').trim().replace(/\n+/g, ' | ');
  const f = [...document.querySelectorAll('main button')].find((e) => e.offsetParent && /^Filtr/.test(e.innerText.trim()));
  const s = document.querySelector('#land-sort-finder');
  return {
    filtr: f ? `«${txt(f)}» disabled=${f.disabled} expanded=${f.getAttribute('aria-expanded')}` : 'none',
    panel: !!s,
    chips: s ? [...s.querySelectorAll('button[aria-pressed]')].map((b) => b.innerText.trim() + (b.getAttribute('aria-pressed') === 'true' ? '*' : '')).join(', ') : null,
    hits: s ? [...s.querySelectorAll('li')].map(txt) : null,
    alert: s?.querySelector('[role=alert]') ? txt(s.querySelector('[role=alert]')) : null,
    toasts: [...document.querySelectorAll('[role=status], [data-sonner-toast], [role=alert]')].filter((e) => !s?.contains(e)).map(txt).filter(Boolean).slice(0, 3),
    callout: txt(document.querySelector('main [role=note], main aside')).slice(0, 60),
    url: location.pathname,
  };
});
const filtr = (p) => p.locator('main button:visible').filter({ hasText: /^Filtr/ }).first();
const chip = (p, name) => p.locator('#land-sort-finder button[aria-pressed]').filter({ hasText: new RegExp(`^${name}$`) });
const navTo = async (p, href) => {
  if (width < 768) { await p.locator('header button').first().click(); await pause(p, 500); }
  await p.locator(`a[href="${href}"]:visible`).first().click(); await pause(p, 1500);
};

try {
  {
    const p = await openApp(browser, '/orchards', width, 900, 'sahib@shoomla.az');
    await pause(p, 1500);
    await filtr(p).click(); await pause(p);
    await chip(p, 'Gala').click(); await pause(p);
    show('A picked', await state(p));
    // detail through the ledger, then back by the browser
    await p.locator('main a[href="/orchards/f1k2"]:visible').first().click(); await pause(p, 1500);
    show('B detail', await state(p));
    await p.goBack(); await pause(p, 1500);
    show('B back to list', await state(p));
    await navTo(p, '/plantings');
    await navTo(p, '/orchards');
    show('C another module and back', await state(p));
    // sign-out, then another user signs in on the same tab
    if (width < 768) { await p.locator('header button').first().click(); await pause(p, 500); }
    await p.getByRole('button', { name: 'Çıxış' }).first().click(); await pause(p, 1500);
    await p.goto('http://localhost:5173/orchards').catch(() => {});
    await pause(p, 1000);
    // the goto above reloads; sign in again in-app without reload is the real path, so do it on the login form shown after sign-out instead
    show('D url after sign-out', p.url());
    await p.close();
  }
  {
    // sign-out without a reload: sign out, then sign in again through the login form the app shows.
    const p = await openApp(browser, '/orchards', width, 900, 'sahib@shoomla.az');
    await pause(p, 1500);
    await filtr(p).click(); await pause(p);
    await chip(p, 'Fuji').click(); await pause(p);
    if (width < 768) { await p.locator('header button').first().click(); await pause(p, 500); }
    await p.getByRole('button', { name: 'Çıxış' }).first().click(); await pause(p, 1500);
    show('E url after sign-out', p.url());
    await p.getByLabel('E-poçt').fill('baxis@shoomla.az');
    await p.getByLabel('Parol').fill('demo1234');
    await p.getByRole('button', { name: 'Daxil ol' }).click(); await pause(p, 2000);
    if (!p.url().endsWith('/orchards')) await navTo(p, '/orchards');
    show('E baxis after sahib signed out (no reload)', await state(p));
    await p.close();
  }
  for (const email of ['baxis@', 'aqronom@', 'muhasib@', 'menecer@', 'operator@']) {
    const p = await openApp(browser, '/orchards', width, 900, `${email}shoomla.az`);
    await pause(p, 2000);
    const s0 = await state(p);
    show(`R ${email} open`, s0);
    if (s0.filtr !== 'none' && !/disabled=true/.test(s0.filtr)) {
      await filtr(p).click(); await pause(p, 800);
      const names = (await state(p)).chips?.split(', ').filter(Boolean) ?? [];
      if (names[0]) { await chip(p, names[0].replace('*', '')).click(); await pause(p, 800); }
      show(`R ${email} picked`, await state(p));
    }
    await p.close();
  }
} finally {
  await browser.close();
}
