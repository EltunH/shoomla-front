// Gate BG4 round 1: the field-work water fact edge set (docs/inventory/drafts/fx2-contract-main.md FX2-1 .. FX2-17).
// App http://localhost:5173 (MSW mock). The «Tamamla» water block on Sİ-016: hours '', '0', 'abc', '24,5', '24', the lake
// options, a double click on «İşi tamamla», Escape; the detail correction on Sİ-017: 25 h, a short reason, a double click;
// the roles that see the correction button. Usage: node scripts/parity/gates/bg4/fw/water-edges.mjs [width]
import { chromium, openApp } from '../../../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const errors = [];
const bad = [];
const step = async (tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
  }
};
function watch(page, label, pick) {
  const seen = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(`${label}: ${m.text()}`));
  page.on('response', (r) => {
    if (r.url().includes('/v1/') && r.status() >= 400)
      bad.push(`${label}: ${r.status()} ${r.request().method()} ${new URL(r.url()).pathname}`);
  });
  page.on('request', (r) => {
    if (pick(r)) seen.push({ method: r.method(), url: new URL(r.url()).pathname + new URL(r.url()).search, body: r.postData() });
  });
  return seen;
}
const overflow = (page) => page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
async function rowOf(page, docNo) {
  const rows = page.locator('tr, li').filter({ hasText: docNo });
  for (let i = 0; i < (await rows.count()); i += 1) if (await rows.nth(i).isVisible()) return rows.nth(i);
  throw new Error(`no visible row ${docNo}`);
}
async function openJournal(email = 'sahib@shoomla.az') {
  const page = await openApp(browser, '/field-work', width, 900, email);
  await page.getByRole('heading', { name: 'Sahə işləri jurnalı' }).waitFor();
  const clear = page.getByRole('button', { name: 'Təmizlə' });
  if (await clear.count()) await clear.first().click();
  await page.getByText('Sİ-001').first().waitFor();
  return page;
}
const dialogText = (dialog) => dialog.innerText().then((t) => t.split('\n').map((s) => s.trim()).filter(Boolean));

// «Tamamla» on Sİ-016: the water block edges.
for (const email of ['sahib@shoomla.az', 'operator@shoomla.az']) {
  await step(`complete ${email}`, async () => {
    const page = await openJournal(email);
    const posts = watch(page, `complete ${email}`, (r) => r.method() === 'POST' && /\/complete$/.test(r.url()));
    const lakes = watch(page, `lakes ${email}`, (r) => /\/v1\/lakes/.test(r.url()));
    const button = (await rowOf(page, 'Sİ-016')).getByRole('button', { name: 'Tamamla' });
    show(`[${email}] Tamamla on Sİ-016`, await button.count());
    if (!(await button.count())) return;
    await button.click();
    const dialog = page.getByRole('dialog', { name: 'İşi tamamla — axşam faktı' });
    await dialog.waitFor();
    await page.waitForFunction(() => {
      const el = document.querySelector('#work-complete-lake');
      return el instanceof HTMLSelectElement && !el.disabled;
    });
    const select = dialog.getByRole('combobox', { name: 'Göl' });
    show(`[${email}] lake options`, await select.locator('option').allTextContents());
    show(`[${email}] lake default`, await select.inputValue());
    show(`[${email}] lakes reads`, lakes.map((l) => l.url));
    await dialog.getByLabel('Axşam: faktiki kəmiyyət').fill('10');
    const hours = dialog.getByLabel(/^Neçə saat/);
    const save = dialog.getByRole('button', { name: 'İşi tamamla' });
    if (email === 'sahib@shoomla.az') {
      await dialog.getByRole('button', { name: 'Veriləcək — işçi borcu' }).click();
      await dialog.getByRole('combobox', { name: /Tapşırıq verən/ }).click();
      await page.getByRole('option', { name: 'Elşən Quliyev' }).click();
    }
    for (const value of ['', '0', 'abc', '-2', '24,5', '25']) {
      await hours.fill(value);
      await hours.blur();
      await page.waitForTimeout(150);
      const disabled = await save.isDisabled();
      if (!disabled) await save.click({ trial: false }).catch(() => {});
      await page.waitForTimeout(400);
      const text = await dialogText(dialog).catch(() => ['(dialog gone)']);
      show(`[${email}] hours «${value}» → save disabled ${disabled}; posts ${posts.length}; messages`, text.filter((t) => /saat|Saat/.test(t) && t.length < 140));
    }
    await hours.fill('24');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
    show(`[${email}] after Escape dialog open`, await dialog.count());
    if (!(await dialog.count())) return;
    await save.dblclick();
    await page.waitForTimeout(1200);
    show(`[${email}] double click → posts`, posts.length);
    const body = JSON.parse(posts[0]?.body ?? '{}');
    show(`[${email}] water keys`, { waterHoursMilli: body.waterHoursMilli, waterLakeId: body.waterLakeId });
    show(`[${email}] dialog after save`, await dialog.count());
    show(`[${email}] overflow`, await overflow(page));
    await page.context().close();
  });
}

// The detail correction on Sİ-017 (has 4 h) and the first fact on Sİ-018 (no hours), per role.
for (const email of ['sahib@shoomla.az', 'menecer@shoomla.az', 'operator@shoomla.az', 'aqronom@shoomla.az', 'baxis@shoomla.az']) {
  await step(`detail ${email}`, async () => {
    const page = await openJournal(email);
    const puts = watch(page, `detail ${email}`, (r) => r.method() === 'PUT' && r.url().endsWith('/water'));
    await (await rowOf(page, 'Sİ-017')).getByRole('button', { name: 'Sİ-017 — ətraflı bax' }).click();
    const detail = page.getByRole('dialog', { name: /Sİ-017/ });
    await detail.waitFor();
    show(`[${email}] Sİ-017 water line`, (await dialogText(detail)).find((l) => l.startsWith('Su:')) ?? null);
    const fix = detail.getByRole('button', { name: 'Su faktını düzəlt' });
    show(`[${email}] «Su faktını düzəlt» buttons`, await fix.count());
    if (!(await fix.count()) || email !== 'sahib@shoomla.az') {
      await page.context().close();
      return;
    }
    await fix.click();
    const hours = detail.getByLabel('Neçə saat');
    const reason = detail.getByLabel('Düzəliş səbəbi');
    const saveBtn = detail.getByRole('button', { name: 'Yadda saxla' });
    for (const [h, r] of [['25', 'Saat səhv yazılıb'], ['0', 'Saat səhv yazılıb'], ['5', 'ab'], ['5', '']]) {
      await hours.fill(h);
      await reason.fill(r);
      const disabled = await saveBtn.isDisabled();
      if (!disabled) await saveBtn.click();
      await page.waitForTimeout(500);
      show(`[${email}] correction ${h} h reason «${r}» → disabled ${disabled}; PUTs ${puts.length}; texts`, (await dialogText(detail)).filter((t) => /saat|səbəb|simvol|24/i.test(t) && t.length < 140));
    }
    await hours.fill('5');
    await reason.fill('Saat səhv yazılıb');
    await saveBtn.dblclick();
    await page.waitForTimeout(1200);
    show(`[${email}] correction double click → PUTs`, puts.map((p) => JSON.parse(p.body ?? '{}')));
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
    // Sİ-018: the first fact, no reason field.
    await step('Sİ-018', async () => {
      await (await rowOf(page, 'Sİ-018')).getByRole('button', { name: 'Sİ-018 — ətraflı bax' }).click();
      const d18 = page.getByRole('dialog', { name: /Sİ-018/ });
      await d18.waitFor();
      show('[sahib] Sİ-018 water line', (await dialogText(d18)).find((l) => /^Su/.test(l)) ?? null);
      const write = d18.getByRole('button', { name: /Su faktını yaz/ });
      show('[sahib] Sİ-018 «Su faktını yaz»', await write.count());
      if (!(await write.count())) return;
      await write.click();
      show('[sahib] Sİ-018 reason field', await d18.getByLabel('Düzəliş səbəbi').count());
      await d18.getByLabel('Neçə saat').fill('3');
      await d18.getByRole('button', { name: 'Yadda saxla' }).click();
      await page.waitForTimeout(800);
      show('[sahib] Sİ-018 PUT', puts.slice(-1).map((p) => JSON.parse(p.body ?? '{}')));
      show('[sahib] Sİ-018 water line after', (await dialogText(d18)).find((l) => /^Su/.test(l)) ?? null);
    });
    show(`[${email}] overflow`, await overflow(page));
    await page.context().close();
  });
}

show('/v1 >= 400', [...new Set(bad)]);
show('console errors', [...new Set(errors)]);
await browser.close();
