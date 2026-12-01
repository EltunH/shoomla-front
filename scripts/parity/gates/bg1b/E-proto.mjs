// Gate BG1b checker E: prototype «Tənzimləmələr» (owner data, Sahib Quba Bağı): every card and row (label, description,
// control, value, placeholder, height), the lease field edge set (very large, spaces, Escape, Tab), the Şamaxı month
// row and its confirm modal, the Mühasib view.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/gates/bg1b/E-proto.mjs [width=1280] [part=all: layout|edges|month|roles]
import { launchLocked } from './lock.mjs';
import { openAs, regTab, farm, toasts, stored, lastAudit, show, wait, topModal } from '../../s3-rs/rs-h.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const on = (n) => part === 'all' || part === n;
const browser = await launchLocked();
const openCfg = async (email = 'sahib@agroshefa.az') => { const p = await openAs(browser, width, email); await regTab(p, width, 'config'); return p; };
const LEASE = 'İcarə bitmə xəbərdarlığı (gün)';

const rowsDump = (p) => p.evaluate(() => [...document.querySelectorAll('main div')].filter((d) => d.style.padding === '14px 20px' && d.children.length >= 2).map((r) => {
  const [txt, ctl] = r.children;
  const inputs = [...ctl.querySelectorAll('input')].map((i) => `${i.type}=«${i.value}»ph«${i.placeholder}»`);
  const btns = [...ctl.querySelectorAll('button')].map((b) => `${b.innerText.trim() || b.title}${getComputedStyle(b).backgroundColor === 'rgb(22, 163, 74)' ? '*' : ''}`);
  return `${txt.children[0]?.innerText} || ${txt.children[1]?.innerText} || ctl«${ctl.innerText.replace(/\n+/g, ' + ')}» ${inputs.join(' ')} [${btns.join('/')}] h${Math.round(r.getBoundingClientRect().height)}`;
}));
const cards = (p) => p.evaluate(() => [...document.querySelectorAll('main div')].filter((d) => d.style.borderRadius === '14px' && d.style.overflow === 'hidden' && d.getBoundingClientRect().width > 0).map((c) => { const r = c.getBoundingClientRect(); return `${c.firstElementChild.innerText.trim().split('\n')[0]}|${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`; }));
const leaseInput = (p) => p.evaluate((label) => {
  const r = [...document.querySelectorAll('main div')].find((d) => d.style.padding === '14px 20px' && d.children[0]?.children[0]?.innerText.trim() === label);
  r?.querySelector('input')?.setAttribute('data-e-lease', '1');
}, LEASE).then(() => p.locator('input[data-e-lease]'));

try {
  if (on('layout')) {
    const p = await openCfg();
    show('cards', await cards(p));
    for (const l of await rowsDump(p)) show('ROW', l);
    show('scroll', await p.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]));
    await farm(p, 'Şamaxı Bağı');
    for (const l of await rowsDump(p)) if (/Maaş|Doza|Norma|İcarə|ödəniş/.test(l)) show('ROW Şamaxı', l);
    await p.context().close();
  }
  if (on('edges')) {
    const p = await openCfg();
    for (const v of ['99999999999', ' 45 ', '180']) {
      const inp = await leaseInput(p);
      await inp.fill(v); await wait(p, 200); await inp.blur(); await wait(p, 500);
      show(`lease «${v}»`, { stored: await stored(p, 'cfgLeaseDays'), shown: await (await leaseInput(p)).inputValue(), audit: (await lastAudit(p))[0], toast: await toasts(p) });
      await wait(p, 2600);
    }
    const inp = await leaseInput(p);
    await inp.fill('190'); await inp.press('Escape'); await wait(p, 300);
    show('Escape while dirty', { stored: await stored(p, 'cfgLeaseDays'), shown: await (await leaseInput(p)).inputValue(), ok: await p.locator('button[title="Yadda saxla"]').count() });
    await p.context().close();
  }
  if (on('month')) {
    const p = await openCfg();
    await farm(p, 'Şamaxı Bağı');
    const m = p.locator('main input[type="month"]');
    show('month input', await m.evaluate((i) => `${i.value}|max ${i.max}|min ${i.min}|${Math.round(i.getBoundingClientRect().width)}x${Math.round(i.getBoundingClientRect().height)}`));
    await m.fill('2019-01'); await wait(p, 300);
    await p.getByText('Təsdiqlə…', { exact: true }).click(); await wait(p, 500);
    show('2019-01 modal', await topModal(p));
    await p.keyboard.press('Escape'); await wait(p, 300);
    show('after Escape modal', !!(await topModal(p)));
    await p.mouse.click(5, 5); await wait(p, 300);
    show('after outside click modal', !!(await topModal(p)));
    await p.context().close();
  }
  if (on('roles')) {
    const p = await openCfg('test@agroshefa.az');
    show('Mühasib role', await p.evaluate(() => document.body.innerText.match(/Mühasib|Sahib|Menecer/g)?.slice(0, 3)));
    for (const l of await rowsDump(p)) show('ROW Mühasib', l);
    await farm(p, 'Şamaxı Bağı').catch(() => undefined);
    for (const l of await rowsDump(p)) if (/Maaş/.test(l)) show('ROW Mühasib Şamaxı', l);
    await p.context().close();
  }
} finally {
  await browser.close();
}
