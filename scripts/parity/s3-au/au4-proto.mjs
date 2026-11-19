// S3 group AU step 1, slice AU4 (audit AR-25, AR-26): «Parolu bərpa et» prefill / resend and the sign-in refusals in
// the prototype. The deactivated account and the frozen tenant are written into this browser context only (the owner
// data has none). Map: wiki/prototype/Auth Logic.md §2-§3 (P:104-161, P:16719-16742).
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-au/au4-proto.mjs [width]
import { chromium, show, wait, step, toasts, loginPage, signIn, mainLines, LOGINS } from './au-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const screen = async (p) => (await p.locator('body').innerText()).split('\n').map((t) => t.trim()).filter(Boolean).filter((t) => !/^(agri|EN|AZ)$/.test(t));
const inputs = (p) => p.evaluate(() => [...document.querySelectorAll('input')].filter((i) => i.offsetParent).map((i) => `${i.type || 'text'}=${i.value}|ph=${i.placeholder}`));
const auditTop = async (p, n = 4) => {
  await p.locator('.agri-nav', { hasText: 'Audit jurnalı' }).click({ timeout: 5000 }).catch(() => {});
  await wait(p, 800);
  return (await mainLines(p, 40)).filter((t) => /Giriş|giriş|deaktiv|dondurul|qeydsiz/.test(t)).slice(0, n);
};

try {
  await step('P forgot prefill', async () => {
    const p = await loginPage(browser, width);
    show('P login inputs', await inputs(p));
    await p.locator('input').first().fill('qa@agroshefa.az');
    await p.locator('span', { hasText: 'Parolu unutmusunuz?' }).click(); await wait(p, 400);
    show('P forgot after login e-mail qa@', { inputs: await inputs(p), screen: (await screen(p)).slice(0, 6) });
    await p.locator('input').first().fill('');
    await p.locator('button', { hasText: 'Girişə qayıt' }).click(); await wait(p, 300);
    show('P back to login inputs', await inputs(p));
    await p.locator('span', { hasText: 'Parolu unutmusunuz?' }).click(); await wait(p, 300);
    show('P forgot again after emptying it', await inputs(p));
    await p.locator('input').first().fill('  yox@  ');
    await p.locator('button', { hasText: 'Bərpa linki göndər' }).click(); await wait(p, 400);
    show('P sent («  yox@  »)', await screen(p));
    await p.locator('span, button', { hasText: /^Yenidən göndər$/ }).first().click(); await wait(p, 400);
    show('P «Yenidən göndər»', { inputs: await inputs(p), screen: (await screen(p)).filter((t) => /Parolu|Bərpa|E-poçt|göndər/.test(t)) });
    await p.locator('input').first().fill('');
    await p.locator('button', { hasText: 'Bərpa linki göndər' }).click(); await wait(p, 400);
    show('P sent (empty)', (await screen(p)).filter((t) => /göndərildi|Bərpa|Yenidən/.test(t)));
    await p.locator('button', { hasText: 'Bərpa linki göndər' }).dblclick().catch(() => {});
    await p.context().close();
  });

  await step('U unknown e-mail', async () => {
    const p = await loginPage(browser, width);
    await signIn(p, 'yox@agroshefa.az', 'demo1234');
    show('U login screen after the refusal', { toasts: await toasts(p), screen: (await screen(p)).slice(0, 4) });
    await signIn(p, LOGINS.sahib);
    show('U toasts after the next sign-in', await toasts(p));
    show('U audit', await auditTop(p));
    await p.context().close();
  });

  await step('W wrong password', async () => {
    const p = await loginPage(browser, width);
    await signIn(p, LOGINS.muhasib, 'yanlış');
    show('W signed in with a wrong password', { head: (await mainLines(p, 2)).join(' / ') });
    await p.context().close();
  });

  await step('X deactivated', async () => {
    const p = await loginPage(browser, width, (s) => {
      const u = s['agriUserData.v1'];
      u.userRegOff = { ...(u.userRegOff || {}), 'sysusers|test@agroshefa.az': true };
    });
    await signIn(p, LOGINS.muhasib, 'demo1234');
    show('X login screen after the refusal', { toasts: await toasts(p), screen: (await screen(p)).slice(0, 4) });
    await signIn(p, 'test@agroshefa.az', 'yanlış');
    show('X deactivated + wrong password: still the login screen', (await screen(p)).slice(0, 3));
    await signIn(p, LOGINS.sahib);
    show('X toasts after the next sign-in', await p.evaluate(() => {
      const stack = [...document.querySelectorAll('div')].find((e) => { const c = getComputedStyle(e); return c.position === 'fixed' && c.zIndex === '130'; });
      return stack ? [...stack.children].map((e) => `${e.innerText.trim().replace(/\n/g, ' ')} | border ${getComputedStyle(e).borderLeftColor}`) : [];
    }));
    show('X audit', await auditTop(p));
    await p.context().close();
  });

  await step('Z frozen tenant', async () => {
    const p = await loginPage(browser, width, (s) => {
      // `_saFrozen` reads saPlatform.v1 .tov.real.status (P:7555); the owner export has no `tov.real`, so it is added here
      const sa = typeof s['saPlatform.v1'] === 'object' && s['saPlatform.v1'] ? s['saPlatform.v1'] : {};
      s['saPlatform.v1'] = { ...sa, tov: { ...(sa.tov || {}), real: { ...((sa.tov || {}).real || {}), status: 'dondurulub', statusReason: 'ödəniş gecikib' } } };
    });
    show('Z login screen (frozen)', (await screen(p)).slice(0, 14));
    await signIn(p, LOGINS.sahib);
    show('Z after «Daxil ol»', { toasts: await toasts(p), screen: (await screen(p)).slice(0, 3) });
    await p.context().close();
  });
} catch (e) {
  console.log('ERR', String(e).slice(0, 600));
}
await browser.close();
