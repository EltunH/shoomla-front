// S3 group FC, slice FC1: the app's «TARİXİ DÜZƏLT» on http://localhost:5173 (docs/inventory/drafts/finance-date-fix-fc1.md
// behaviour table B-1 .. B-22 and readers). MSW state lives per page load, so each part works inside one page.
// Usage: node scripts/parity/s3-fc/fc1-app.mjs [width] [base|flow|roles]
//   base   B-1 .. B-7, B-22: box, input, button, sizes and colours (any width)
//   flow   B-12, B-13, B-16, readers (Məsrəf row, Kassa journal, party balance), payment line, lock line (1280)
//   roles  B-17 .. B-21: void, wage row, sale, Mühasib, Baxış, Menecer, «Bütün bağlar»
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'base';
const browser = await chromium.launch();
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const wait = (p, ms = 500) => p.waitForTimeout(ms);
const step = async (tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
  }
};
const lastDialog = (p) => p.locator('[role=dialog]').last();
const dialogText = (p) =>
  lastDialog(p)
    .innerText()
    .then((t) => t.split('\n').map((x) => x.trim()).filter(Boolean));
const toasts = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('[data-toast]')].map((x) => x.innerText.trim()),
  );
const go = async (p, tab) => {
  await p.getByRole('link', { name: 'Maliyyə' }).first().click().catch(() => undefined);
  await wait(p, 600);
  if (tab) {
    const more = p.getByRole('button', { name: 'Daha çox' });
    const direct = p.locator('nav[aria-label] button', { hasText: tab }).first();
    if (!(await direct.count()) && (await more.count())) await more.click();
    await p.locator('nav[aria-label] button', { hasText: tab }).first().click();
    await wait(p, 900);
  }
};
const search = async (p, text) => {
  const box = p.locator('main input[placeholder^="axtar"]').first();
  await box.fill(text, { timeout: 8000 });
  await wait(p, 1000);
};
const openRecord = async (p, docNo) => {
  await search(p, docNo);
  await p.getByRole('button', { name: `${docNo} — ətraflı bax` }).first().click();
  await wait(p, 900);
};
const box = (p) =>
  p.evaluate(() => {
    const d = [...document.querySelectorAll('[role=dialog]')].at(-1);
    const title = d && [...d.querySelectorAll('div')].find((x) => x.innerText.trim() === 'TARİXİ DÜZƏLT');
    if (!title) return { box: null, noEdit: d?.innerText.includes('Bu qeyd redaktə olunmur') ?? null };
    const wrap = title.parentElement;
    const r = wrap.getBoundingClientRect();
    const input = wrap.querySelector('input[type=date]');
    const ir = input.getBoundingClientRect();
    const button = [...wrap.querySelectorAll('button')].find((b) => b.innerText.trim() === 'Tarixi saxla');
    const br = button?.getBoundingClientRect();
    const bs = button && getComputedStyle(button);
    const error = [...wrap.querySelectorAll('p')].find((x) => /Dövr bağlıdır|gec ola bilməz/.test(x.innerText));
    const es = error && getComputedStyle(error);
    const dr = d.getBoundingClientRect();
    return {
      dialog: `${Math.round(dr.width)}x${Math.round(dr.height)}`,
      box: `${Math.round(r.width)}x${Math.round(r.height)}`,
      boxBg: getComputedStyle(wrap).backgroundColor,
      input: `${Math.round(ir.width)}x${Math.round(ir.height)}`,
      value: input.value,
      disabledInput: input.disabled,
      button: button
        ? {
            size: `${Math.round(br.width)}x${Math.round(br.height)}`,
            bg: bs.backgroundColor,
            cursor: bs.cursor,
            font: `${bs.fontSize} / ${bs.fontWeight}`,
            disabled: button.disabled,
          }
        : null,
      error: error ? { text: error.innerText, color: es.color, font: es.fontSize } : null,
      hint: [...wrap.querySelectorAll('p')].at(-1)?.innerText,
    };
  });
const setDate = async (p, value) => {
  await lastDialog(p).locator('input[type=date]').fill(value);
  await wait(p, 300);
};
const close = async (p) => {
  await lastDialog(p).getByRole('button', { name: 'Bağla' }).last().click();
  await wait(p, 500);
};
const farmSwitch = async (p, name) => {
  await p.getByRole('button', { name: /Quba Bağı|Şamaxı Bağı|Bütün bağlar/ }).first().click();
  await p.getByText(name, { exact: true }).last().click();
  await wait(p, 900);
};

try {
  if (part === 'base') {
    const p = await openApp(browser, '/finance?tab=opex', width);
    await wait(p, 900);
    await step('B-1 open MS-002', async () => {
      await openRecord(p, 'MS-002');
      show('B-1 box', await box(p));
    });
    await step('B-22 focus + Tab', async () => {
      await lastDialog(p).locator('input[type=date]').focus();
      await p.keyboard.press('Tab');
      await wait(p, 200);
      show('B-22 button', (await box(p)).button);
    });
    for (const [tag, value] of [
      ['B-2 same date', '2026-09-15'],
      ['B-3 empty', ''],
      ['B-4 later date', '2026-09-20'],
      ['B-6 earlier date', '2026-09-01'],
      ['B-7 far future', '2099-01-01'],
    ]) {
      await step(tag, async () => {
        await setDate(p, value);
        const b = await box(p);
        show(tag, { value: b.value, button: b.button, error: b.error });
      });
    }
    await step('B-15 Escape', async () => {
      await p.keyboard.press('Escape');
      await wait(p, 500);
      show('B-15 dialogs after Escape', await p.locator('[role=dialog]').count());
    });
  }

  if (part === 'flow') {
    const p = await openApp(browser, '/finance?tab=opex', width);
    await wait(p, 900);
    await step('B-12 save MS-001 (paid) by double click', async () => {
      await openRecord(p, 'MS-001');
      await setDate(p, '2026-10-01');
      const patches = [];
      p.on('request', (r) => {
        if (r.method() === 'PATCH' && r.url().includes('/business-date')) patches.push(r.url());
      });
      await lastDialog(p).getByRole('button', { name: 'Tarixi saxla' }).dblclick();
      await wait(p, 1200);
      show('B-13 PATCH count', patches.length);
      show('B-12 toasts', await toasts(p));
      show('B-12 dialog open', await p.locator('[role=dialog]').count());
      show('B-12 date line', (await dialogText(p)).filter((x) => /^\d{2}\.\d{2}\.\d{4}/.test(x)).slice(0, 2));
      show('B-12 box after', await box(p));
      await close(p);
    });
    await step('D-17 Məsrəf row MS-001', async () => {
      await search(p, 'MS-001');
      show(
        'D-17 Məsrəf row',
        await p.locator('main tbody tr', { hasText: 'MS-001' }).first().innerText().then((t) => t.replace(/\s+/g, ' ')),
      );
    });
    await step('B-16 reopen', async () => {
      await p.getByRole('button', { name: 'MS-001 — ətraflı bax' }).first().click();
      await wait(p, 900);
      show('B-16 input after reopen', (await box(p)).value);
      await close(p);
    });
    await step('D-17 Kassa journal MS-001', async () => {
      await go(p, 'Kassa');
      show(
        'D-17 Kassa rows MS-001',
        await p.locator('main tr', { hasText: 'MS-001' }).evaluateAll((r) => r.map((x) => x.innerText.replace(/\s+/g, ' ').slice(0, 160))),
      );
    });
    await step('Payment on MS-002', async () => {
      await go(p, 'Məsrəf');
      await search(p, 'MS-002');
      await p.locator('main tbody tr', { hasText: 'MS-002' }).first().getByRole('button', { name: /^Ödə — / }).click();
      await wait(p, 900);
      const d = lastDialog(p);
      await d.getByRole('textbox', { name: /^Məbləğ/ }).fill('200');
      await d.locator('input[type=date]').last().fill('2026-10-20');
      for (const combo of await d.getByRole('combobox').all()) {
        if (!(await combo.isVisible())) continue;
        const value = await combo.inputValue().catch(() => '');
        if (value) continue;
        await combo.click();
        await wait(p, 300);
        const option = p.getByRole('option').first();
        if (await option.count()) await option.click();
        await wait(p, 300);
      }
      const saveButton = d.getByRole('button', { name: 'Ödənişi qeyd et' }).last();
      if (await saveButton.isDisabled()) {
        show('Payment save disabled, dialog', (await dialogText(p)).slice(0, 40));
        await p.keyboard.press('Escape');
        await wait(p, 400);
        return;
      }
      await d.getByRole('button', { name: 'Ödənişi qeyd et' }).last().click({ timeout: 8000 });
      await wait(p, 1200);
      show('Payment toasts', await toasts(p));
      show('Payment dialogs left', await p.locator('[role=dialog]').count());
      if (await p.locator('[role=dialog]').count()) {
        show('Payment dialog text', (await dialogText(p)).slice(0, 30));
        await p.keyboard.press('Escape');
        await wait(p, 400);
      }
    });
    await step('B-5 payment line', async () => {
      await openRecord(p, 'MS-002');
      show('B-5 payments in detail', (await dialogText(p)).filter((x) => /^ÖD-/.test(x)));
      for (const value of ['2026-10-21', '2026-10-20', '2026-09-01']) {
        await setDate(p, value);
        const b = await box(p);
        show(`B-4/B-5 ${value}`, { button: b.button, error: b.error });
      }
      await close(p);
    });
    await step('D-17 party balance MS-002 after a save', async () => {
      await openRecord(p, 'MS-002');
      await setDate(p, '2026-09-01');
      await lastDialog(p).getByRole('button', { name: 'Tarixi saxla' }).click();
      await wait(p, 1200);
      show('MS-002 save toasts', await toasts(p));
      await close(p);
      await go(p, 'Kassa');
      const party = p.locator('main', { hasText: 'Box Pak MMC' }).getByText('Box Pak MMC', { exact: false }).first();
      await party.click();
      await wait(p, 900);
      show('D-17 party detail lines', (await dialogText(p)).filter((x) => /MS-002|01\.09\.2026/.test(x)).slice(0, 6));
      await p.keyboard.press('Escape');
      await wait(p, 400);
    });
    await step('B-8 / B-11 lock line', async () => {
      await go(p, '');
      await p.locator('button[title^="Dövr kilidi"]').first().click();
      await wait(p, 700);
      await lastDialog(p).getByLabel('Kilid tarixi').fill('2026-09-20');
      await lastDialog(p).getByRole('button', { name: 'Saxla' }).click();
      await wait(p, 1200);
      show('Lock toasts', await toasts(p));
      if (await p.locator('[role=dialog]').count()) {
        show('Lock dialog left', (await dialogText(p)).slice(0, 12));
        await p.keyboard.press('Escape');
      }
      await go(p, 'Məsrəf');
      await openRecord(p, 'MS-002');
      for (const value of ['2026-09-25', '2026-10-25']) {
        await setDate(p, value);
        const b = await box(p);
        show(`B-8/B-11 MS-002 ${value}`, { button: b.button, error: b.error });
      }
      await close(p);
      await openRecord(p, 'MS-003');
      show('MS-003 stored', (await box(p)).value);
      for (const value of ['2026-09-20', '2026-09-21']) {
        await setDate(p, value);
        const b = await box(p);
        show(`B-9/B-10 MS-003 ${value}`, { button: b.button, error: b.error });
      }
      await close(p);
    });
  }

  if (part === 'readers') {
    const p = await openApp(browser, '/finance', width);
    await wait(p, 900);
    const saveOn = async (docNo, value) => {
      await p.getByRole('button', { name: `${docNo} — ətraflı bax` }).first().click();
      await wait(p, 900);
      await setDate(p, value);
      await lastDialog(p).getByRole('button', { name: 'Tarixi saxla' }).click();
      await wait(p, 1200);
      show(`${docNo} toasts`, await toasts(p));
      await close(p);
    };
    await step('D-17 Gəlir GS-001', async () => {
      await saveOn('GS-001', '2026-10-05');
      show(
        'D-17 Gəlir row GS-001',
        await p.locator('main tr', { hasText: 'GS-001' }).evaluateAll((r) => r.map((x) => x.innerText.replace(/\s+/g, ' ').slice(0, 140))),
      );
    });
    await step('D-17 Sərmayə SR-001', async () => {
      await go(p, 'Sərmayə');
      await saveOn('SR-001', '2026-10-06');
      show(
        'D-17 Sərmayə row SR-001',
        await p.locator('main tr', { hasText: 'SR-001' }).evaluateAll((r) => r.map((x) => x.innerText.replace(/\s+/g, ' ').slice(0, 140))),
      );
    });
    await step('D-17 Maya explain', async () => {
      await go(p, 'Məsrəf');
      // The driver-pay record of Sİ-007 (Alma bağı · 1-ci kvartal) is a Maya explain line.
      await openRecord(p, 'MS-060');
      await setDate(p, '2026-10-07');
      await lastDialog(p).getByRole('button', { name: 'Tarixi saxla' }).click();
      await wait(p, 1200);
      show('MS-060 toasts', await toasts(p));
      await close(p);
      await go(p, 'Maya');
      const rows = p.locator('main [title^="Ətraflı bax"]');
      show('Maya explain openers', await rows.count());
      for (let i = 0; i < Math.min(await rows.count(), 6); i += 1) {
        await rows.nth(i).click();
        await wait(p, 900);
        const hit = (await dialogText(p)).filter((x) => /MS-060/.test(x));
        if (hit.length) {
          show('D-17 Maya explain MS-060', (await dialogText(p)).filter((x, j, all) => /MS-060/.test(x) || /MS-060/.test(all[j - 1] ?? '') || /MS-060/.test(all[j + 1] ?? '')));
          break;
        }
        await p.keyboard.press('Escape');
        await wait(p, 400);
      }
    });
  }

  if (part === 'roles') {
    for (const [email, label] of [
      ['sahib@shoomla.az', 'Sahib'],
      ['muhasib@shoomla.az', 'Mühasib'],
      ['baxis@shoomla.az', 'Baxış'],
      ['menecer@shoomla.az', 'Menecer'],
    ]) {
      const p = await openApp(browser, '/finance?tab=opex', width, 900, email);
      await wait(p, 900);
      await step(`B-19/B-20 ${label} MS-002`, async () => {
        await openRecord(p, 'MS-002');
        show(`${label} MS-002`, await box(p));
        await close(p);
      });
      if (label === 'Sahib') {
        await step('B-17 void MS-006', async () => {
          await openRecord(p, 'MS-006');
          show('B-17 MS-006', await box(p));
          await close(p);
        });
        await step('B-18 wage MS-021', async () => {
          await openRecord(p, 'MS-021');
          show('B-18 MS-021', await box(p));
          await close(p);
        });
        await step('B-18 sale GS-001', async () => {
          await go(p, 'Gəlir');
          await p.getByRole('button', { name: 'GS-001 — ətraflı bax' }).first().click();
          await wait(p, 900);
          show('B-18 GS-001', await box(p));
          await close(p);
        });
        await step('B-21 «Bütün bağlar» MS-002', async () => {
          await farmSwitch(p, 'Bütün bağlar');
          await go(p, 'Məsrəf');
          await openRecord(p, 'MS-002');
          show('B-21 all farms MS-002', await box(p));
          await close(p);
        });
      }
      await p.context().close();
    }
  }
} finally {
  await browser.close();
}
