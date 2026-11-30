// S3 RC6 readers (inventory docs/inventory/drafts/registry-catalog-materials-rc6.md «Readers»): the purchase drawer's
// «+ Yeni material əlavə et… (tam forma — vahid, doza, PHI)» opens the registry form and puts the saved material, or the
// duplicate's existing one, into the purchase (owner Q260 a, Q255 a, planned); a switched-off material leaves the
// purchase picker (R-2, L-13) and the opening stock import (R-9, Q189); a minimum set in the registry is the catalogue
// minimum the stock rows' `belowMinimum` reads (R-5).
import { screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { USERS } from '@/mocks/fixtures';
import { MATERIALS } from '@/mocks/materials';
import { issueSession } from '@/mocks/session';
import { env } from '@/shared/config/env';
import { MODULE_PATHS, ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';

vi.setConfig({ testTimeout: 30_000 });
const t = i18n.t.bind(i18n);
const ADD = t('materials.purchaseForm.addMaterial');

async function openPurchase() {
  signInAs('sahib@shoomla.az');
  const rendered = renderApp(MODULE_PATHS.materials);
  await rendered.user.click(await screen.findByRole('button', { name: t('materials.purchase') }));
  const drawer = await screen.findByRole('dialog', { name: t('materials.purchaseForm.title') });
  const material = within(drawer).getByLabelText<HTMLInputElement>(
    new RegExp(`^${t('materials.purchaseForm.material')}`),
  );
  const options = async () => {
    await rendered.user.click(material);
    await within(drawer).findAllByRole('option');
    return within(drawer)
      .getAllByRole('option')
      .map((option) => option.textContent);
  };
  return { ...rendered, drawer, material, options };
}

const call = (path: string, body: object) => {
  const owner = USERS.find((candidate) => candidate.email === 'sahib@shoomla.az');
  const { accessToken } = issueSession(owner?.id ?? '');
  return fetch(`${env.apiBaseUrl}/v1${path}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
};

test('I-43 (Q260 a): «+ Yeni material…» opens the registry form; the saved material goes into the purchase', async () => {
  const { user, drawer, material } = await openPurchase();
  await user.click(material);
  await user.click(within(drawer).getByRole('button', { name: ADD }));
  const form = await screen.findByRole('dialog', { name: 'Yeni material' });
  await user.type(within(form).getByLabelText(/^Ad/), 'Damcı borusu');
  await user.selectOptions(within(form).getByLabelText(/^Vahid/), 'metr');
  await user.click(within(form).getByRole('button', { name: t('common.actions.add') }));
  expect(await screen.findByText('Yadda saxlanıldı')).toBeInTheDocument();
  await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Yeni material' })).toBeNull());
  await waitFor(() => expect(material).toHaveValue('Damcı borusu'));
});

test('I-19, I-43 (Q255 a): a duplicate typed there puts the existing material into the purchase', async () => {
  const { user, drawer, material } = await openPurchase();
  await user.click(material);
  await user.click(within(drawer).getByRole('button', { name: ADD }));
  const form = await screen.findByRole('dialog', { name: 'Yeni material' });
  await user.type(within(form).getByLabelText(/^Ad/), 'anker');
  await user.click(within(form).getByRole('button', { name: t('common.actions.add') }));
  expect(
    await screen.findByText('«Anker» artıq var — mövcud material seçildi.'),
  ).toBeInTheDocument();
  await waitFor(() => expect(material).toHaveValue('Anker'));
});

test('I-7 (L-13, R-2): a switched-off material is not a purchase option', async () => {
  const { options } = await openPurchase();
  const listed = await options();
  expect(listed).toContain('Əlcək');
  expect(listed).not.toContain('Mis kuporosu');
});

test('I-7, I-41 (R-9, Q189): the opening stock import refuses a switched-off material', async () => {
  // BW8h3: `POST /v1/imports/opening-stock` with the template CSV; an unknown material is a 422 IM-rows line.
  const response = await call('/imports/opening-stock', {
    farmId: 'f1',
    dryRun: true,
    csv: 'Material;Miqdar;Qiymət (₼/vahid);Qeyd\nMis kuporosu;5;;',
  });
  expect(response.status).toBe(422);
  const body = (await response.json()) as {
    error: { rule: string; details: { errors: { line: number; column: string }[] } };
  };
  expect(body.error.rule).toBe('IM-rows');
  expect(body.error.details.errors).toEqual([
    expect.objectContaining({ line: 2, column: 'Material' }),
  ]);
});

test('I-13 (R-5): a minimum set in the registry makes the stock row below minimum', async () => {
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(ROUTES.registryTab('materials'));
  const table = await screen.findByRole('table');
  const row = await within(table).findByRole('button', { name: 'Redaktə et: Karbamid' });
  await user.click(row);
  const form = await screen.findByRole('dialog', { name: 'Redaktə — material' });
  await user.type(within(form).getByLabelText(/^Minimum anbar qalığı/), '100000');
  await user.click(within(form).getByRole('button', { name: t('common.actions.save') }));
  expect(await screen.findByText('Karbamid yeniləndi')).toBeInTheDocument();
  const karbamid = MATERIALS.find((item) => item.id === 'mat-f1-urea');
  expect(karbamid?.minStockMilli).toBe(100_000_000);
});
