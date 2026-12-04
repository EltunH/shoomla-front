// Group NT, slice NT2 (docs/inventory/drafts/nt-gate-nits.md NT-6 .. NT-9, «NT2 build»): the open gate nits of the
// registry import and the land wizard. NT-6: a switched-off product in the «Sortlar» import says it is switched off
// (the backend refuses it: `catalogue-check.service.ts:47-62`), not «naməlum». NT-7: a 422 `3.4.5-amount` naming
// `sectionGapCm` on a parcel without sections shows the Q656 text in the sections step callout. NT-8: the mock
// `/parcels/preview` answer keeps to the app's contract at a huge row spacing. NT-9: the import save toasts and closes on
// the write's answer, without waiting for the list refresh.
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import i18n, { type ParseKeys } from 'i18next';
import { http } from 'msw';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { parcelPreviewSchema } from '@/features/land/schemas';
import { wizardErrorOf } from '@/features/land/wizardErrors';
import { db } from '@/mocks/db';
import { USERS } from '@/mocks/fixtures';
import { apiError } from '@/mocks/respond';
import { issueSession } from '@/mocks/session';
import { ApiError } from '@/shared/api';
import { env } from '@/shared/config/env';
import { ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';
import { BASE_TERMS } from './terms';

vi.setConfig({ testTimeout: 30_000 });
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const SAHIB = 'sahib@shoomla.az';
const HEAD = 'Sort adı;Məhsul;Yetişmə;Saxlama';

async function openVarietyImport() {
  useFarmScopeStore.setState({ selection: 'f1' });
  signInAs(SAHIB);
  const view = renderApp(ROUTES.registryTab('varieties'));
  await view.user.click(await screen.findByRole('button', { name: 'İmport' }));
  const dialog = await screen.findByRole('dialog');
  const box = within(dialog).getByRole<HTMLTextAreaElement>('textbox');
  const paste = (text: string) => fireEvent.change(box, { target: { value: text } });
  return { ...view, dialog, paste };
}
const previewRows = (dialog: HTMLElement) =>
  within(within(dialog).getByRole('list', { name: 'Önizləmə' }))
    .getAllByRole('listitem')
    .map((item) => [...item.children].map((cell) => cell.textContent).join(' '));

test('NT-6: a switched-off product («Heyva») reads «deaktivdir», an unknown one «naməlum məhsul»', async () => {
  const { dialog, paste } = await openVarietyImport();
  paste([HEAD, 'Heyva BF;Heyva;;', 'Naməlum BF;Banan;;', 'Aktiv BF;Alma;;'].join('\n'));
  await within(dialog).findByText(
    '1 yeni · 0 dəyişiksiz (ötürülür) · 2 xəta',
    {},
    { timeout: 6000 },
  );
  expect(previewRows(dialog)).toEqual([
    '2 XƏTA Heyva BF · Heyva — məhsul «Heyva» deaktivdir',
    '3 XƏTA Naməlum BF · Banan — naməlum məhsul «Banan»',
    '4 YENİ Aktiv BF · Alma',
  ]);
});

const amountRefusal = (field: string) =>
  new ApiError({
    status: 422,
    code: 'VALIDATION',
    message: 'Contract yearly amount would pass what the register can hold',
    rule: '3.4.5-amount',
    details: { field },
  });

describe('NT-7: 422 3.4.5-amount on `sectionGapCm`', () => {
  test('without sections → the sections step callout; with sections → the gap field (unchanged)', () => {
    expect(wizardErrorOf(amountRefusal('sectionGapCm'), false)).toEqual({
      kind: 'step',
      step: 2,
      messageKey: 'land.errors.geometryAmount',
    });
    expect(wizardErrorOf(amountRefusal('sectionGapCm'), true)).toEqual({
      kind: 'field',
      step: 2,
      field: 'sectionGap',
      messageKey: 'land.errors.geometryAmount',
    });
  });

  test('live: the edit wizard of «2-ci kvartal» (no sections) refused on the gap shows the Q656 text on step 3', async () => {
    expect(db.parcels.find((item) => item.id === 'f1k2')!.sectionLengthsCm).toBeNull();
    server.use(
      http.patch(`${v1}/parcels/:id`, () =>
        apiError(
          422,
          'VALIDATION',
          'Contract yearly amount would pass what the register can hold',
          {
            rule: '3.4.5-amount',
            details: { field: 'sectionGapCm' },
          },
        ),
      ),
    );
    useFarmScopeStore.setState({ selection: 'f1' });
    signInAs(SAHIB);
    const { user } = renderApp(ROUTES.parcel('f1k2'));
    await user.click(await screen.findByRole('button', { name: t('land.detail.edit') }));
    const drawer = await screen.findByRole('dialog');
    const spacing = within(drawer).getByLabelText(t('land.wizard.rowSpacing'), { exact: false });
    const before = (spacing as HTMLInputElement).value;
    await user.clear(spacing);
    await user.type(spacing, String(Number(before.replace(',', '.')) + 0.1).replace('.', ','));
    const primary = async (key: ParseKeys) => {
      const button = within(drawer).getByRole('button', { name: t(key) });
      await waitFor(() => expect(button).toBeEnabled());
      await new Promise((resolve) => setTimeout(resolve, 450));
      await user.click(button);
    };
    await primary('land.wizard.next');
    await primary('land.wizard.next');
    await primary('land.wizard.next');
    await primary('common.actions.save');
    expect(
      await within(drawer).findByText(t('land.errors.geometryAmount', BASE_TERMS)),
    ).toBeInTheDocument();
    expect(
      within(drawer).getByLabelText(t('land.wizard.hasSections', BASE_TERMS)),
    ).not.toBeChecked();
  });
});

test('NT-8: the mock preview of «2-ci kvartal» keeps to the app contract: a 1e12 m row spacing is a 422, not a figure past 2^53', async () => {
  const user = USERS.find((item) => item.email === SAHIB)!;
  const parcel = db.parcels.find((item) => item.id === 'f1k2')!;
  const preview = async (rowSpacingCm: number) => {
    const response = await fetch(`${v1}/parcels/preview`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${issueSession(user.id).accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        // The edit wizard's body (gate FX5 C1 typed «1000000000000» m into «Cərgə arası» of f1k2).
        farmId: 'f1',
        productId: parcel.productId,
        parcelId: parcel.id,
        position: parcel.position,
        rowSpacingCm,
        treeSpacingCm: parcel.treeSpacingCm,
        rowGroups: parcel.rowGroups.map((group) => ({
          rowCount: group.rowCount,
          lengthCm: group.lengthCm,
          treesPerRow: null,
        })),
        sectionLengthsCm: parcel.sectionLengthsCm,
        sectionGapCm: parcel.sectionGapCm,
        trellis: null,
      }),
    });
    const json = (await response.json()) as { data?: unknown; error?: { code?: string } };
    return { status: response.status, ...json };
  };
  const huge = await preview(100_000_000_000_000);
  expect([huge.status, huge.error?.code]).toEqual([422, 'VALIDATION']);
  const usual = await preview(parcel.rowSpacingCm);
  expect(usual.status).toBe(200);
  expect(parcelPreviewSchema.safeParse(usual.data).error?.issues ?? []).toEqual([]);
});

test('NT-9: the import save toasts and closes on the write answer while the list refresh hangs', async () => {
  const { dialog, paste } = await openVarietyImport();
  paste([HEAD, 'Asılı BF;Alma;;'].join('\n'));
  await within(dialog).findByText(
    '1 yeni · 0 dəyişiksiz (ötürülür) · 0 xəta',
    {},
    { timeout: 6000 },
  );
  // From here the catalogue list never answers.
  server.use(http.get(`${v1}/varieties`, () => new Promise<never>(() => undefined)));
  const save = within(dialog).getByRole('button', { name: /^Yaz — / });
  await waitFor(() => expect(save).toBeEnabled());
  fireEvent.click(save);
  expect(await screen.findByText('İmport: 1 yeni, 0 ötürüldü')).toBeInTheDocument();
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
});
