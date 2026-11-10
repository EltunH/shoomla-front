import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { db } from '@/mocks/db';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';

// S3 B3 (audit F2-02): Ziyan «Material» with a kvartal takes that kvartal's field material (inventory
// docs/inventory/drafts/finance-ziyan-field-material.md, map wiki/prototype/Finance Ziyan Dialogs Logic.md §2.1).
const t = i18n.t.bind(i18n);
const plain = (text: string | null | undefined) => (text ?? '').replace(/[\u00a0\u202f]/g, ' ');

async function openRecord() {
  signInAs('sahib@shoomla.az');
  const view = renderApp(`${MODULE_PATHS.finance}?tab=write-offs`);
  await screen.findByText(t('finance.writeOffs.note'));
  await view.user.click(screen.getByRole('button', { name: t('finance.writeOffForm.new') }));
  const dialog = within(await screen.findByRole('dialog', { name: 'Ziyan qeydi' }));
  fireEvent.change(dialog.getByRole('combobox', { name: 'Kateqoriya' }), {
    target: { value: 'MATERIAL' },
  });
  return { ...view, dialog };
}
const choose = async (
  user: ReturnType<typeof renderApp>['user'],
  combobox: HTMLElement,
  option: RegExp,
) => {
  await user.click(combobox);
  await user.click(await within(combobox.parentElement!).findByRole('option', { name: option }));
};
const fieldTros = () =>
  db.fieldMaterials
    .filter((item) => item.parcelId === 'f1k1' && item.name === 'Tros')
    .reduce((sum, item) => sum + item.quantityMilli, 0);

test('I-1 .. I-10: a kvartal with field material: label, options, flow, over, FIFO, save, row and detail source', async () => {
  const { user, dialog } = await openRecord();
  expect(dialog.getByText('(anbardan)')).toBeVisible();
  await choose(user, dialog.getByRole('combobox', { name: /^Kvartal/ }), /^Alma bağı · 1-ci/);
  expect(await dialog.findByText('(sahədən — Alma bağı · 1-ci kvartal)')).toBeVisible();
  expect(
    dialog.getByText(
      'Yadda saxlayanda yazdığınız miqdar SEÇİLƏN KVARTALDAKI sahə materialından çıxır və «Yararsız» sətrinə köçür — sahə qalığı real azalır. Pul hərəkəti yaranmır: alış xərci onsuz da yazılıb.',
    ),
  ).toBeVisible();
  const material = dialog.getByRole('combobox', { name: /^Material/ });
  await user.click(material);
  const options = (await within(material.parentElement!).findAllByRole('option')).map((item) =>
    plain(item.textContent),
  );
  expect(options).toEqual([
    'Məftil — sahədə 8 400 metr',
    'Tros — sahədə 1 200 metr',
    'Gripler — sahədə 2 400 ədəd',
    'Anker — sahədə 120 ədəd',
  ]);
  await user.click(within(material.parentElement!).getByRole('option', { name: /^Tros/ }));
  expect(dialog.getByRole('textbox', { name: /^Vahid/ })).toHaveValue('metr');
  expect(dialog.getByRole('textbox', { name: /^Nə zərər gördü/ })).toHaveValue('Tros');
  const quantity = dialog.getByRole('textbox', { name: /^Miqdar/ });
  await user.type(quantity, '99999');
  expect(
    await dialog.findByText(
      (_, node) =>
        node?.tagName === 'P' &&
        plain(node.textContent) ===
          'Qalıqdan çox yazmayın — 1 200 metr var (sahədən — Alma bağı · 1-ci kvartal).',
    ),
  ).toBeVisible();
  const save = dialog.getByRole('button', { name: 'Qeyd et' });
  expect(save).toBeDisabled();
  await user.clear(quantity);
  await user.type(quantity, '5');
  expect(
    await dialog.findByText((_, node) =>
      plain(node?.textContent).startsWith('Dəyər partiya qiymətindən (FIFO): ≈ 10 ₼'),
    ),
  ).toBeVisible();
  await waitFor(() => expect(save).toBeEnabled());
  await user.click(save);
  expect(await screen.findByText('Ziyan yazıldı — anbar qalığı azaldı (yararsız)')).toBeVisible();
  expect(fieldTros()).toBe(1_195_000);
  expect(db.writeOffs.at(-1)).toMatchObject({ value: 1_000, quantityMilli: 5_000 });
  const tail = await screen.findByText('sahədən (Alma bağı · 1-ci kvartal) yararsıza köçürülüb', {
    exact: false,
  });
  expect(tail).toBeVisible();
});

test('I-4: a kvartal without field material says so', async () => {
  const { user, dialog } = await openRecord();
  await choose(user, dialog.getByRole('combobox', { name: /^Kvartal/ }), /^Alma bağı · 2-ci/);
  expect(
    await dialog.findByText(
      'Bu kvartalda qeydli sahə materialı yoxdur. Anbar materialı üçün Kvartal xanasını «— bütün bağ» edin; sahə materialı kvartala iş qeydi sərfi və ya kvartal quruluşu ilə düşür.',
    ),
  ).toBeVisible();
});

test('I-11: a stock pick is dropped when a kvartal is chosen (app decision Q77)', async () => {
  const { user, dialog } = await openRecord();
  const material = dialog.getByRole('combobox', { name: /^Material/ });
  await user.click(material);
  const first = (await within(material.parentElement!).findAllByRole('option'))[0]!;
  await user.click(first);
  expect(dialog.getByRole('textbox', { name: /^Nə zərər gördü/ })).not.toHaveValue('');
  await choose(user, dialog.getByRole('combobox', { name: /^Kvartal/ }), /^Alma bağı · 1-ci/);
  expect(dialog.getByRole('textbox', { name: /^Nə zərər gördü/ })).toHaveValue('');
  expect(dialog.getByRole('button', { name: 'Qeyd et' })).toBeDisabled();
});
