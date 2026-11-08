// regress-2026-11-08 scratch copy of scripts/parity/a3-fw/gate-att/s7-pending-box.mjs with one fix in relogin (see comment there).
// Gate FW-08 S7: the pending banner box (border, padding, «Təsdiqlə») and whether the dialog reopens on the last date
// after a save and after «Ləğv et». Prototype: owner data + a pending day yesterday; app: Operator writes yesterday,
// then the Sahib in the same page session.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-fw/gate-att/s7-pending-box.mjs [proto|app] [width]
import { card, chromium, iso, openDialog, openTab, saveBtn, setDate, show } from '../../a3-fw/gate-att/lib.mjs';

const side = process.argv[2] ?? 'proto';
const width = Number(process.argv[3] ?? 1280);
const browser = await chromium.launch();
const dmy = (d) => d.split('-').reverse().join('.');

const box = (p) =>
  p.evaluate(() => {
    const vis = (e) => e && e.getClientRects().length > 0;
    const c = document.querySelector('[role="dialog"]') ?? [...document.querySelectorAll('.agri-modal-card')].filter(vis).at(-1);
    const hits = [...c.querySelectorAll('div, p, span')].filter((e) => vis(e) && /SAHİB TƏSDİQİ GÖZLƏYİR/.test(e.innerText));
    const b = hits.find((e) => getComputedStyle(e).backgroundColor === 'rgb(255, 251, 235)');
    if (!b) return null;
    const s = getComputedStyle(b);
    const r = b.getBoundingClientRect();
    const btn = [...b.querySelectorAll('button')].find((x) => x.innerText.trim() === 'Təsdiqlə');
    const bs = btn ? getComputedStyle(btn) : null;
    const br = btn?.getBoundingClientRect();
    return {
      text: b.innerText.replace(/\n+/g, ' | '),
      w: Math.round(r.width),
      h: Math.round(r.height),
      border: s.borderTopColor,
      pad: `${s.paddingTop} ${s.paddingLeft}`,
      font: `${s.fontSize}/${s.fontWeight}`,
      display: `${s.display} gap ${s.columnGap}`,
      approve: btn ? `${Math.round(br.width)}x${Math.round(br.height)} ${bs.backgroundColor} ${bs.fontSize}/${bs.fontWeight} pad ${bs.paddingTop} ${bs.paddingLeft} r ${bs.borderRadius}` : null,
    };
  });

async function relogin(p, email) {
  await p.getByRole('button', { name: /^Çıxış$/ }).first().click();
  await p.waitForTimeout(800);
  await p.getByLabel('E-poçt').fill(email);
  await p.getByLabel('Parol').fill('demo1234');
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForLoadState('networkidle');
  await p.evaluate(() => {
    history.pushState({}, '', '/field-work');
    window.dispatchEvent(new PopStateEvent('popstate'));
  });
  await p.waitForTimeout(900);
  // regress-2026-11-08 fix attempt: report where the sign-in landed; reach Sahə işləri through the side link if needed.
  console.log('relogin url: ' + JSON.stringify(p.url()) + ' ' + JSON.stringify((await p.locator('main').innerText().catch(() => '')).slice(0, 200)));
  if (!(await p.getByRole('button', { name: /Davamiyyət tabeli/ }).count())) {
    await p.getByRole('link', { name: /Sahə işləri/ }).first().click().catch((e) => console.log('nav: ' + e.message.slice(0, 120)));
    await p.waitForTimeout(1200);
  }
  await p.getByRole('button', { name: /Davamiyyət tabeli/ }).first().click();
  await p.waitForTimeout(600);
}

try {
  let p;
  if (side === 'proto') {
    p = await openTab(browser, 'proto', width, {
      mutate: (u) => {
        const d = iso(-1);
        u.userAttendance = [{ id: 'attG', date: d, farm: 'f1', staff: ['Elnur Məmmədov'], gm: [], note: '', who: 'Rəşad Hüseynov', when: `${dmy(d)} 10:00`, pending: 1 }, ...(u.userAttendance ?? [])];
      },
    });
  } else {
    // 1280 only: the sidebar logout is visible without the menu.
    p = await openTab(browser, 'app', 1280, { email: 'operator@shoomla.az' });
    await openDialog(p);
    await setDate(p, iso(-1));
    await p.getByRole('button', { name: /^Hamısını seç$/ }).click();
    await saveBtn(p).click();
    await p.waitForTimeout(900);
    await relogin(p, 'sahib@shoomla.az');
    if (width !== 1280) {
      await p.setViewportSize({ width, height: 900 });
      await p.waitForTimeout(500);
    }
  }
  await openDialog(p);
  await setDate(p, iso(-2));
  await p.getByRole('button', { name: /^Hamısını seç$/ }).click();
  await saveBtn(p).click();
  await p.waitForTimeout(900);
  await openDialog(p);
  show('D1 date after a save on today-2', (await card(p)).date.value);
  await setDate(p, iso(-1));
  show('D2 pending box', await box(p));
  await p.getByRole('button', { name: /^Ləğv et$/ }).last().click();
  await p.waitForTimeout(300);
  await openDialog(p);
  show('D3 date after Ləğv et on today-1', (await card(p)).date.value);
} catch (e) {
  console.error(e);
} finally {
  await browser.close();
}
