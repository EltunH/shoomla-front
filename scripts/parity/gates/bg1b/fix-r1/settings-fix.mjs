// BG1b round 1 fixes G-36, G-37, G-41 (= BG2 G-7) and BG2 G-8: Reyestr › Tənzimləmələr live, plus the users footer
// (G-18). Usage: node scripts/parity/gates/bg1b/fix-r1/settings-fix.mjs [width=1280]   (app dev server on :5173)
import { archiveFarm, launchLocked, mainLines, noSideScroll, pickFarm, recordWrites, show, start, wait, writes } from './lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await launchLocked();
const step = async (tag, fn) => { try { await fn(); } catch (e) { show(`${tag} FAILED`, String(e).split('\n')[0]); } };
const callouts = (p) => p.evaluate(() => [...document.querySelectorAll('main *')].filter((e) => e.children.length === 0 && /Sahib yazır|aça bilər|arxivdədir/.test(e.textContent)).map((e) => e.textContent.trim()));
const archivedNotice = (p) => p.evaluate(() => [...document.querySelectorAll('body *')].filter((e) => e.children.length === 0 && /^Bu bağ arxivdədir/.test(e.textContent.trim())).length);

try {
  await step('G-37 muhasib', async () => {
    const p = await start(browser, '/registry/config', width, 'muhasib@shoomla.az');
    show(`G-37 muhasib callout @${width}`, await callouts(p));
    show('no side scroll', await noSideScroll(p));
    await p.context().close();
  });

  await step('G-36 two quick saves', async () => {
    const p = await start(browser, '/registry/config', width, 'sahib@shoomla.az');
    await recordWrites(p);
    const lease = p.getByRole('textbox', { name: 'İcarə bitmə xəbərdarlığı (gün)', exact: true });
    const tara = p.getByRole('textbox', { name: 'Kənar tara xəbərdarlığı (gün)', exact: true });
    await lease.fill('100');
    await tara.click(); // blur of the lease: its save starts
    await tara.fill('25');
    await lease.click(); // the tara is left at once, before the first answer lands
    await wait(p, 1500);
    show('G-36 writes', (await writes(p)).map((w) => `${w.method} ${w.path} ${w.status} ${w.body}`));
    show('G-36 errors', await p.evaluate(() => [...document.querySelectorAll('main p[role=alert]')].map((e) => e.textContent.trim())));
    show('G-36 values', [await lease.inputValue(), await tara.inputValue()]);
    await p.context().close();
  });

  await step('G-41 archived Şamaxı', async () => {
    const p = await start(browser, '/registry/config', width, 'sahib@shoomla.az');
    await pickFarm(p, 'Şamaxı Bağı');
    await wait(p, 600);
    show('active Şamaxı: month inputs / «Təsdiqlə…»', [await p.locator('main input[type=month]').count(), await p.getByRole('button', { name: 'Təsdiqlə…' }).count()]);
    await archiveFarm(p, 'f2');
    await pickFarm(p, 'Quba Bağı');
    await pickFarm(p, 'Şamaxı Bağı');
    await wait(p, 800);
    await recordWrites(p);
    show(`archived: notice count @${width}`, await archivedNotice(p));
    show('archived: role callouts', await callouts(p));
    show('archived: month inputs / «Təsdiqlə…»', [await p.locator('main input[type=month]').count(), await p.getByRole('button', { name: 'Təsdiqlə…' }).count()]);
    show('archived: salary row', (await mainLines(p)).filter((line) => /yazılmayıb|arxivdəki/.test(line)));
    show('archived: textboxes', await p.locator('main input[type=text], main input:not([type])').count());
    show('no side scroll', await noSideScroll(p));
    await p.context().close();
  });

  await step('G-18 users footer', async () => {
    const p = await start(browser, '/registry/users', width, 'sahib@shoomla.az');
    show(`G-18 footer @${width}`, (await mainLines(p)).filter((line) => /^Rol icazələri|^Rollar sabitdir/.test(line)));
    await p.context().close();
  });
} finally {
  await browser.close();
}
