// Gate BG4 r1, bw8g BW8g5 rows with forced answers: G5-3 / G5-4 / G5-12 (day rows without the name extras), G5-5
// (a crew line gender null), G5-8 (3.6.4-14), G5-10 (423), G5-11 (approve 409; approve double click on a slow POST),
// G5-13 .. G5-16 (the tabel exactly AttendanceResponseDTO: every extra stripped), G5-17 (403 on the tabel / on the days),
// G5-18 (422 under «Bütün bağlar»), the dialog edges (count 0 / empty / 2,5; save double click; Escape). Sahib, Quba.
// Usage: node scripts/parity/gates/bg4/bw8g/s-att.mjs [width]
import {
  chromium, clearToasts, err, go, keysOf, lines, openStubbed, overflow, pickFarm, setRules, show, takeLog, toasts, wait,
} from './lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
let page;
const step = async (tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
    await page.keyboard.press('Escape').catch(() => {});
    await wait(page, 400);
  }
};
const DAYS = '^/v1/attendance-days\\?';
const TABEL = '^/v1/work-entries/attendance\\?';
const STRIP_DAY = "for (const d of json.data) { delete d.names; delete d.updatedByName; delete d.approvedByName; } return json;";
const NULL_GENDER = "for (const d of json.data) { if (d.crews[0]) d.crews[0].gender = null; } return json;";
const DTO_TABEL =
  "const t=json.data; return {data:{month:t.month, staff:t.staff.map(s=>({employeeId:s.employeeId,days:s.days,entries:s.entries})), dayWage:t.dayWage.map(w=>({categoryId:w.categoryId,gender:w.gender,headDays:w.headDays,...(w.earned!==undefined?{earned:w.earned}:{})})), days:t.days.map(d=>({date:d.date,employeeIds:d.employeeIds,dayWage:d.dayWage.map(h=>({categoryId:h.categoryId,gender:h.gender,heads:h.heads}))}))}};";

const openTab = async () => {
  await page.getByRole('button', { name: 'Davamiyyət tabeli' }).click();
  await wait(page, 1800);
};
const mainLines = async () => lines(await page.locator('main').innerText());
const todayLine = async () => (await mainLines()).filter((l) => /^Bu gün|təsdiq gözləyir$|yazılmayıb|Xəta|yüklənmədi|alınmadı/.test(l));
const dlg = () => page.getByRole('dialog', { name: 'Günlük davamiyyət' });
const openDialog = async () => {
  await page.getByRole('button', { name: 'Davamiyyət yaz' }).click();
  await dlg().waitFor();
  await wait(page, 900);
};
const section = (title) =>
  page.locator('section', { has: page.getByRole('heading', { name: title }) }).innerText().then((t) => lines(t).slice(0, 16)).catch(() => 'absent');
const fresh = async (email = 'sahib@shoomla.az', rules = []) => {
  if (page) await page.context().close();
  page = await openStubbed(browser, '/field-work', width, email);
  await setRules(page, rules);
  if (!new URL(page.url()).pathname.startsWith('/field-work')) await go(page, '/field-work');
  if (email === 'sahib@shoomla.az') await pickFarm(page, 'Quba Bağı');
  if (email === 'teskilat@shoomla.az') await pickFarm(page, 'Bütün bağlar');
  await openTab();
};
console.log(`== width ${width} ==`);

await step('G5-3 / G5-4 / G5-12 days without the name extras', async () => {
  await fresh('sahib@shoomla.az', [{ method: 'GET', path: DAYS, fn: STRIP_DAY }]);
  show('G5-3 today card', await todayLine());
  await openDialog();
  show('G5-3/4 dialog', lines(await dlg().innerText()).filter((l) => /qeydi göstərilir|yazdı|təsdiq|kateqoriya|—/.test(l)).slice(0, 10));
  show('G5-4 staff names', await dlg().locator('button[aria-pressed]').allInnerTexts());
  show('G5-4 category selects', await dlg().getByLabel('kateqoriya seçin', { exact: true }).evaluateAll((ss) => ss.map((s) => s.selectedOptions[0]?.innerText)));
  await dlg().getByLabel('Gün', { exact: true }).fill('2026-10-26');
  await wait(page, 1200);
  show('G5-12 approved day banner', lines(await dlg().innerText()).filter((l) => /qeydi göstərilir|təsdiq|SAHİB|pəncərə/.test(l)));
  await page.keyboard.press('Escape');
});

await step('G5-5 gender null', async () => {
  await fresh('sahib@shoomla.az', [{ method: 'GET', path: DAYS, fn: NULL_GENDER }]);
  await openDialog();
  show('G5-5 dialog', lines(await dlg().innerText()).filter((l) => /cins/.test(l)));
  show('G5-5 gender buttons', await dlg().getByRole('button', { name: /^(Kişi|Qadın)$/ }).evaluateAll((bs) => bs.slice(0, 4).map((b) => `${b.innerText}=${b.getAttribute('aria-pressed')}`)));
  await takeLog(page);
  await dlg().getByRole('button', { name: 'Saxla', exact: true }).click();
  await wait(page, 1500);
  const put = (await takeLog(page)).find((c) => c.method === 'PUT');
  show('G5-5 PUT crews[0]', put?.body?.crews?.[0] ?? 'no PUT');
  show('G5-5 toasts', await toasts(page));
  await page.keyboard.press('Escape');
});

await step('G5-8 / G5-10 / 500 / edges / dbl', async () => {
  await fresh();
  await openDialog();
  for (const [tag, status, body] of [
    ['G5-8 3.6.4-14', 422, err('VALIDATION', 'window', '3.6.4-14', { field: 'day', earliest: '2026-11-28', today: '2026-12-01' })],
    ['G5-9 crew[1]', 422, err('VALIDATION', 'twice', '3.6.4-14-crew', { field: 'crews[1]' })],
    ['G5-10 423', 423, err('LOCKED', 'locked', 'R-52')],
    ['G5-7 409', 409, err('STALE_UPDATE', 'stale')],
    ['500', 500, err('INTERNAL', 'boom')],
  ]) {
    if ((await dlg().count()) === 0) await openDialog();
    await dlg().getByLabel('qeyd (istəyə bağlı)').fill(`yoxlama ${tag}`);
    const before = lines(await dlg().innerText());
    await clearToasts(page);
    await setRules(page, [{ method: 'PUT', path: '^/v1/attendance-days/', status, body, times: 1 }]);
    await takeLog(page);
    await dlg().getByRole('button', { name: 'Saxla', exact: true }).click();
    await wait(page, 1600);
    const log = await takeLog(page);
    show(`${tag} PUTs`, log.filter((c) => c.method === 'PUT').length);
    show(`${tag} rereads`, log.filter((c) => c.method === 'GET').map((c) => c.path.split('?')[0]));
    show(`${tag} toasts`, await toasts(page));
    show(`${tag} open`, await dlg().count());
    if (await dlg().count()) show(`${tag} new texts`, lines(await dlg().innerText()).filter((l) => !before.includes(l)));
  }
  if ((await dlg().count()) === 0) await openDialog();
  const count = dlg().getByLabel('say', { exact: true }).first();
  for (const v of ['0', '', '2,5', '-1']) {
    if ((await dlg().count()) === 0) await openDialog();
    await count.fill(v);
    const before = lines(await dlg().innerText());
    await setRules(page, [{ method: 'PUT', path: '^/v1/attendance-days/', status: 500, body: err('INTERNAL', 'x'), times: 1 }]);
    await takeLog(page);
    await dlg().getByRole('button', { name: 'Saxla', exact: true }).click();
    await wait(page, 1200);
    const puts = (await takeLog(page)).filter((c) => c.method === 'PUT');
    show(`count «${v}» PUTs`, puts.map((c) => c.body.crews?.[0]));
    if (await dlg().count()) show(`count «${v}» new texts`, lines(await dlg().innerText()).filter((l) => !before.includes(l)));
    if (await dlg().count()) show(`count «${v}» errors`, await dlg().evaluate((r) => [...r.querySelectorAll('[aria-invalid=true]')].map((n) => { const id = n.getAttribute('aria-describedby'); const d = id && document.getElementById(id.split(' ')[0]); return d ? d.innerText : '(no text)'; })));
  }
  if ((await dlg().count()) === 0) await openDialog();
  await dlg().getByLabel('say', { exact: true }).first().fill('21');
  await setRules(page, [{ method: 'PUT', path: '^/v1/attendance-days/', delay: 1500, fn: 'return json;' }]);
  await takeLog(page);
  const save = dlg().getByRole('button', { name: 'Saxla', exact: true });
  await save.dblclick();
  await wait(page, 300);
  show('dbl busy', await save.evaluate((b) => ({ disabled: b.disabled, ariaBusy: b.getAttribute('aria-busy') })).catch(() => 'gone'));
  await wait(page, 2200);
  show('dbl PUTs', (await takeLog(page)).filter((c) => c.method === 'PUT').length);
  if ((await dlg().count()) === 0) await openDialog();
  {
    await dlg().getByLabel('qeyd (istəyə bağlı)').fill('yarım');
    await page.keyboard.press('Escape');
    await wait(page, 600);
    show('Escape open', await dlg().count());
  }
});

await step('G5-11 approve 409 + dbl', async () => {
  await fresh('sahib@shoomla.az', [{ method: 'POST', path: '/approve$', status: 409, body: err('STALE_UPDATE', 'already'), times: 1 }]);
  await openDialog();
  await dlg().getByLabel('Gün', { exact: true }).fill('2026-10-26');
  await wait(page, 1200);
  const approve = page.getByRole('button', { name: /Təsdiqlə/ }).first();
  show('approve buttons', await page.getByRole('button', { name: /Təsdiqlə/ }).count());
  await takeLog(page);
  await approve.click();
  await wait(page, 1500);
  show('409 approve posts', (await takeLog(page)).filter((c) => c.method === 'POST').map((c) => keysOf(c.body)));
  show('409 toasts', await toasts(page));
  await setRules(page, [{ method: 'POST', path: '/approve$', delay: 1500, fn: 'return json;' }]);
  if ((await page.getByRole('button', { name: /Təsdiqlə/ }).count()) > 0) {
    await page.getByRole('button', { name: /Təsdiqlə/ }).first().dblclick();
    await wait(page, 2500);
    show('dbl approve posts', (await takeLog(page)).filter((c) => c.method === 'POST').length);
    show('dbl toasts', await toasts(page));
  }
});

await step('G5-13 .. G5-16 tabel exactly the DTO', async () => {
  await fresh('sahib@shoomla.az', [{ method: 'GET', path: TABEL, fn: DTO_TABEL }]);
  await page.getByLabel('Ay:').fill('2026-10');
  await wait(page, 1800);
  show('G5-13 staff', await section('Daimi işçilər — adbaad iştirak'));
  show('G5-14 crews', await section('Günəmuzd — kateqoriya-cins üzrə (bu ay)'));
  show('G5-15 days', await section('Günlük tabel'));
  await page.locator('section', { has: page.getByRole('heading', { name: 'Daimi işçilər — adbaad iştirak' }) }).getByRole('button', { name: /Elşən Quliyev/ }).click();
  await wait(page, 1000);
  show('G5-16 staff month', lines(await page.getByRole('dialog').last().innerText()).slice(0, 14));
  show('G5-16 overflow', await overflow(page));
  await page.keyboard.press('Escape');
});

await step('G5-17 403 on the tabel; 403 on the days', async () => {
  await fresh('sahib@shoomla.az', [{ method: 'GET', path: TABEL, status: 403, body: err('FORBIDDEN_SCOPE', 'no') }]);
  show('G5-17 tabel 403 main', (await mainLines()).slice(0, 14));
  await fresh('sahib@shoomla.az', [{ method: 'GET', path: DAYS, status: 403, body: err('FORBIDDEN_SCOPE', 'no') }]);
  show('G5-17 days 403 main', (await mainLines()).slice(0, 14));
  show('G5-17 sheet still', await section('Günəmuzd — kateqoriya-cins üzrə (bu ay)'));
});

await step('G5-18 Bütün bağlar 422', async () => {
  await fresh('teskilat@shoomla.az', [
    { method: 'GET', path: 'farmId=all', status: 422, body: err('VALIDATION', 'all', undefined, { field: 'farmId' }) },
  ]);
  show('G5-18 main', (await mainLines()).slice(0, 16));
  show('G5-18 write button', await page.getByRole('button', { name: 'Davamiyyət yaz' }).count());
});
show('console', page.__bad);
await browser.close();
