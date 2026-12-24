import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { db } from '@/mocks/db';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';
import { BASE_TERMS } from './terms';

// S3 B3 (audit F2-02): Ziyan «Material» with a kvartal takes that kvartal's field material (inventory
// docs/inventory/drafts/finance-ziyan-field-material.md, map wiki/prototype/Finance Ziyan Dialogs Logic.md §2.1).
const t = i18n.t.bind(i18n);
const plain = (text: string | null | undefined) => (text ?? '').replace(/[\u00a0\u202f]/g, ' ');

async function openRecord() {
  signInAs('sahib@shoomla.az');
  const view = renderApp(`${MODULE_PATHS.finance}?tab=write-offs`);
  await screen.findByText(t('finance.writeOffs.note'));
  await view.user.click(screen.getByRole('button', { name: t('finance.tabs.write-offs.action') }));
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
      'Yadda saxlayanda yazdığınız miqdar SEÇİLƏN KVARTAL ÜZRƏ sahə materialından çıxır və «Yararsız» sətrinə köçür — sahə qalığı real azalır. Pul hərəkəti yaranmır: alış xərci onsuz da yazılıb.',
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
  // BW8j8: a loss always names its reason (owner 2026-11-30).
  await user.type(dialog.getByRole('textbox', { name: /^Səbəb/ }), 'qırıldı');
  expect(
    await dialog.findByText((_, node) =>
      // The backend prices no field material (`WriteOffMaterialPreviewResponseDTO.value` null).
      plain(node?.textContent).startsWith('Partiya qiymətsizdir'),
    ),
  ).toBeVisible();
  await waitFor(() => expect(save).toBeEnabled());
  await user.click(save);
  expect(await screen.findByText('Ziyan yazıldı — anbar qalığı azaldı (yararsız)')).toBeVisible();
  expect(fieldTros()).toBe(1_195_000);
  expect(db.writeOffs.at(-1)).toMatchObject({ value: null, quantityMilli: 5_000 });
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
      'Bu kvartal üzrə qeydli sahə materialı yoxdur. Anbar materialı üçün Kvartal xanasını «— bütün bağ» edin; sahə materialı kvartal üzrə iş qeydi sərfi və ya kvartal quruluşu ilə düşür.',
    ),
  ).toBeVisible();
});

test('I-11: a stock pick is dropped when a kvartal is chosen (app decision Q77)', async () => {
  const { user, dialog } = await openRecord();
  const material = dialog.getByRole('combobox', { name: /^Material/ });
  await user.click(material);
  const first = (await within(material.parentElement!).findAllByRole('option'))[0]!;
  await user.click(first);
  expect(material).not.toHaveValue('');
  // Store material asks no description: the backend has no key for it (c5.md, request 6).
  expect(dialog.queryByRole('textbox', { name: /^Nə zərər gördü/ })).toBeNull();
  await choose(user, dialog.getByRole('combobox', { name: /^Kvartal/ }), /^Alma bağı · 1-ci/);
  expect(dialog.getByRole('combobox', { name: /^Material/ })).toHaveValue('');
  expect(dialog.getByRole('textbox', { name: /^Nə zərər gördü/ })).toHaveValue('');
  expect(dialog.getByRole('button', { name: 'Qeyd et' })).toBeDisabled();
});

// Gate round 1 (docs/inventory/gates/finance-ziyan-field-material.md).
async function saveTros(reason = 'qırıldı') {
  const view = await openRecord();
  const { user, dialog } = view;
  await choose(user, dialog.getByRole('combobox', { name: /^Kvartal/ }), /^Alma bağı · 1-ci/);
  await choose(user, dialog.getByRole('combobox', { name: /^Material/ }), /^Tros/);
  await user.type(dialog.getByRole('textbox', { name: /^Miqdar/ }), '5');
  if (reason) await user.type(dialog.getByRole('textbox', { name: /^Səbəb/ }), reason);
  const save = dialog.getByRole('button', { name: 'Qeyd et' });
  await waitFor(() => expect(save).toBeEnabled());
  await user.click(save);
  await screen.findByText('Ziyan yazıldı — anbar qalığı azaldı (yararsız)');
  return view;
}

test('G-2, G-3: the field loss detail goes to its kvartal; like a store disposal it has no × (BW8j8 J8-13)', async () => {
  const { user } = await saveTros();
  await user.click(
    await screen.findByRole('button', {
      name: t('finance.writeOffs.openDetailOf', { object: 'Tros — Alma bağı · 1-ci kvartal' }),
    }),
  );
  const detail = within(
    await screen.findByRole('dialog', { name: t('finance.writeOffs.detail.title') }),
  );
  expect(
    detail.getByRole('button', { name: t('finance.writeOffs.detail.goToParcel', BASE_TERMS) }),
  ).toBeVisible();
  expect(
    detail.getByText('sahədən (Alma bağı · 1-ci kvartal) yararsıza köçürmə — stok azalıb'),
  ).toBeVisible();
  await user.click(detail.getAllByRole('button', { name: t('common.actions.close') }).at(-1)!);
  // A material that left the stock is corrected by a count, not deleted from the journal (openapi, owner Q605 default).
  expect(
    screen.queryByRole('button', {
      name: t('finance.writeOffs.deleteOf', { object: 'Tros — Alma bağı · 1-ci kvartal' }),
    }),
  ).toBeNull();
});

test('G-4, G-5, G-7, G-10: field read error with retry; a field 409 says field; +0.004 is not over; Escape asks first', async () => {
  server.use(
    http.get('*/v1/parcels/:id/field-materials', () =>
      HttpResponse.json({ error: { code: 'INTERNAL', message: 'x' } }, { status: 500 }),
    ),
  );
  const { user, dialog } = await openRecord();
  // The category changed: Escape asks (owner Q717 a, slice OB8), «Formaya qayıt» keeps the form.
  await user.keyboard('{Escape}');
  await user.click(await screen.findByRole('button', { name: 'Formaya qayıt' }));
  expect(screen.getByRole('dialog', { name: 'Ziyan qeydi' })).toBeVisible();
  await choose(user, dialog.getByRole('combobox', { name: /^Kvartal/ }), /^Alma bağı · 1-ci/);
  expect(await dialog.findByRole('button', { name: t('common.actions.retry') })).toBeVisible();
  server.resetHandlers();
  await user.click(dialog.getByRole('button', { name: t('common.actions.retry') }));
  await choose(user, dialog.getByRole('combobox', { name: /^Material/ }), /^Tros/);
  await user.type(dialog.getByRole('textbox', { name: /^Miqdar/ }), '1200,004');
  await user.type(dialog.getByRole('textbox', { name: /^Səbəb/ }), 'qırıldı');
  const save = dialog.getByRole('button', { name: 'Qeyd et' });
  await waitFor(() => expect(save).toBeEnabled());
  expect(dialog.queryByText(/^Qalıqdan çox/)).toBeNull();
  server.use(
    http.post('*/v1/finance/write-offs', () =>
      HttpResponse.json(
        { error: { code: 'STOCK_INSUFFICIENT', message: 'x', details: { availableMilli: 1 } } },
        { status: 409 },
      ),
    ),
  );
  await user.click(save);
  expect(await screen.findByText(t('finance.writeOffForm.fieldShort', BASE_TERMS))).toBeVisible();
});

// Gate round 2 closeout.
test('R2-1: every journal row names its kvartal like the picker («Alma bağı · 1-ci kvartal», P:13726, P:13732-13736)', async () => {
  const { user, dialog } = await openRecord();
  fireEvent.change(dialog.getByRole('combobox', { name: 'Kateqoriya' }), {
    target: { value: 'PRODUCT' },
  });
  await choose(user, dialog.getByRole('combobox', { name: /^Kvartal/ }), /^Alma bağı · 1-ci/);
  await user.type(dialog.getByRole('textbox', { name: /^Nə zərər gördü/ }), 'Dolu vurdu');
  await user.type(dialog.getByRole('textbox', { name: /^Səbəb/ }), 'dolu');
  const save = dialog.getByRole('button', { name: 'Qeyd et' });
  await waitFor(() => expect(save).toBeEnabled());
  await user.click(save);
  expect(await screen.findByText('Dolu vurdu — Alma bağı · 1-ci kvartal')).toBeVisible();
  expect(screen.queryByText(/ · Kvartal \d/)).toBeNull();
  expect(screen.queryByText(/— Kvartal \d/)).toBeNull();
});

test('R2-2: a failed stock read offers a retry in «Material» without a kvartal', async () => {
  server.use(
    http.get('*/v1/materials/stock', () =>
      HttpResponse.json({ error: { code: 'INTERNAL', message: 'x' } }, { status: 500 }),
    ),
  );
  const { dialog } = await openRecord();
  expect(await dialog.findByRole('button', { name: t('common.actions.retry') })).toBeVisible();
});
