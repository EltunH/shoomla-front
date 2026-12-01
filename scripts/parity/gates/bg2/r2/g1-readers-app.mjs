// Gate BG2 round 2, G-1 readers of the shared src/shared/lib/nameKeys.ts: the SearchSelect quick add (Gəlir
// «Müştəri» picker) and systemLabels.looksLike (Reyestr › Vahidlər form, system rows compared by their shown label).
// Usage: node scripts/parity/gates/bg2/r2/g1-readers-app.mjs [width] > <scratchpad>/g1-readers-app-<width>.txt
import { flush, go, open, overflow, show, wait } from '../lib.mjs';
import { launch } from './lock.mjs';

const width = Number(process.argv[2] ?? 1280);
const step = async (tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
  }
};

const browser = await launch();
try {
  console.log(`== Gəlir «Müştəri» quick add @${width}`);
  await step('picker', async () => {
    const { context, page, log } = await open(browser, { email: 'sahib@shoomla.az', width, path: '/finance?tab=income' });
    await page.getByRole('button', { name: 'Yeni gəlir', exact: true }).first().click();
    const dialog = page.getByRole('dialog', { name: 'Yeni gəlir' });
    await dialog.waitFor();
    const picker = dialog.getByRole('combobox', { name: /^Müştəri/ });
    for (const text of ['Aaf Meyve MMC', 'AAF MEYVƏ MMC', ' aaf meyvə mmc ', 'Aaf Meyvə MMC.', 'Aaf-Meyvə MMC', 'Zz']) {
      await picker.click();
      await picker.fill(text);
      await wait(page, 300);
      show(`«${text}»`, await page.evaluate(() => {
        const list = document.querySelector('[role=listbox]');
        const box = list?.parentElement;
        return {
          options: [...(list?.querySelectorAll('[role=option]') ?? [])].map((o) => o.textContent.trim()).slice(0, 4),
          note: box?.querySelector('p[role=status]')?.innerText.trim() ?? null,
          add: [...(box?.querySelectorAll('button') ?? [])].map((b) => b.innerText.trim()).filter((t) => t.startsWith('+')),
        };
      }));
    }
    show('overflow', await overflow(page));
    flush('picker', log);
    await context.close();
  });

  console.log(`== Reyestr › Vahidlər form @${width}`);
  await step('units', async () => {
    const { context, page, log } = await open(browser, { email: 'sahib@shoomla.az', width, path: '/registry/units' });
    show('rows', (await page.locator('main').innerText()).split('\n').map((t) => t.trim()).filter(Boolean).slice(0, 30));
    await page.getByRole('button', { name: /Yeni vahid/ }).first().click();
    const dialog = page.getByRole('dialog').last();
    await dialog.waitFor();
    const name = dialog.getByRole('textbox').first();
    for (const text of ['kq.', 'KQ', 'Kq', 'Ədəd.', 'edəd', 'litr ', 'Zzz']) {
      await name.fill(text);
      await wait(page, 900);
      show(`«${text}»`, { notes: await dialog.locator('[role=status]').allInnerTexts(), alerts: await dialog.locator('[role=alert]').allInnerTexts() });
    }
    flush('units', log);
    await context.close();
  });
} finally {
  await browser.close();
}
