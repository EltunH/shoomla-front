// S3 RC2 (inventory docs/inventory/drafts/registry-catalog-losses-rc2.md): add / edit / delete / status switch on
// «İtki səbəbləri» and its reader, the tree-loss dialog reason list. Built on the «Tövsiyəm» line of the open owner
// questions: Q210 a (one active per orchard row, read by the table and the picker), Q211 a (409 against every reason of
// the orchard, off ones too; a typed tree-loss reason reuses a folded match), Q212 a (a rename does not collide with
// its own row), Q213 a (the delete impact counts this orchard's loss records), Q215 a (the 409 text on the field).
import { screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { db } from '@/mocks/db';
import { STAMP } from '@/mocks/fixtures';
import { env } from '@/shared/config/env';
import { MODULE_PATHS, ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { recordRequests, slowDoubleClick } from './requests';
import { server } from './server';

const t = i18n.t.bind(i18n);
const lossesPath = ROUTES.registryTab('losses');
const down = () =>
  HttpResponse.json({ error: { code: 'UNAVAILABLE', message: 'down' } }, { status: 503 });

let next = 0;
const userLossReason = (farmId: string, name: string, active = true) => ({
  id: `lr-test-${String((next += 1))}`,
  createdAt: STAMP,
  farmId,
  name,
  systemKey: null,
  active,
  updatedAt: STAMP,
});
const lossRecord = (plantingId: string, reason: string) => ({
  id: `ls-test-${String((next += 1))}`,
  plantingId,
  qty: 1,
  reason,
  lossReasonId: null,
  lossDate: '2026-08-01',
  fromRow: null,
  toRow: null,
  filledByPlantingId: null,
  filledOn: null,
  movedToParcelId: null,
  movedToPlantingId: null,
  createdAt: '2026-08-01T09:00:00.000Z',
  updatedAt: '2026-08-01T09:00:00.000Z',
});

/** Quba: «Külək» (on, free), «Dolu» (off). */
function seed() {
  db.lossReasons = [
    ...db.lossReasons,
    userLossReason('f1', 'Külək'),
    userLossReason('f1', 'Dolu', false),
  ];
}

const rowOf = (table: HTMLElement, name: string) =>
  within(table)
    .getAllByRole('row')
    .find((tr) => within(tr).queryAllByRole('cell')[0]?.textContent === name) as HTMLElement;
const names = (table: HTMLElement) =>
  within(table)
    .getAllByRole('row')
    .slice(1)
    .map((tr) => within(tr).getAllByRole('cell')[0]?.textContent);

async function openLosses() {
  seed();
  signInAs('sahib@shoomla.az');
  const rendered = renderApp(lossesPath);
  const table = await screen.findByRole('table');
  await waitFor(() => expect(names(table)).toContain('Külək'));
  return { ...rendered, table };
}

async function openCreate() {
  const rendered = await openLosses();
  await rendered.user.click(screen.getByRole('button', { name: 'Yeni səbəb' }));
  const dialog = await screen.findByRole('dialog', { name: 'Yeni itki səbəbi' });
  return {
    ...rendered,
    dialog,
    name: within(dialog).getByLabelText(/Səbəb/),
    add: within(dialog).getByRole('button', { name: t('common.actions.add') }),
  };
}

async function openEdit(name: string) {
  const rendered = await openLosses();
  await rendered.user.click(
    within(rowOf(rendered.table, name)).getByRole('button', { name: /Redaktə et/ }),
  );
  const form = await screen.findByRole('dialog', { name: 'Redaktə — itki səbəbi' });
  return {
    ...rendered,
    form,
    name: within(form).getByLabelText(/Səbəb/),
    save: within(form).getByRole('button', { name: t('common.actions.save') }),
  };
}

/** The tree-loss dialog of Quba › 1-ci kvartal › Fuji, its «Səbəb» options. */
async function lossDialogReasons(user: ReturnType<typeof renderApp>['user']) {
  const panel = await screen.findByRole('region', { name: 'Alma · 1-ci kvartal' });
  // The Fuji card stays open after a save; a second click would fold it.
  if (!within(panel).queryByRole('button', { name: t('plantings.card.loss') })) {
    await user.click(within(panel).getByRole('button', { name: /Fuji/ }));
  }
  await user.click(within(panel).getByRole('button', { name: t('plantings.card.loss') }));
  const dialog = await screen.findByRole('dialog', { name: t('plantings.lossDialog.title') });
  const select = within(dialog).getByLabelText(t('plantings.lossDialog.reason'));
  await waitFor(() => expect(select).toBeEnabled());
  return {
    dialog,
    select,
    options: () => [...(select as HTMLSelectElement).options].map((option) => option.text),
  };
}

describe('step 4: add', () => {
  // BW8b2: the gate is 3 (openapi `CreateLossReasonRequestDTO.name` minLength 3, owner Q497 a; the prototype's 2).
  test('I-11, I-12 (Q497 a): «Yeni itki səbəbi»: one field, placeholder, max 120, create note, 420 card; the gate ≥ 3', async () => {
    const { user, dialog, name, add } = await openCreate();
    expect(name).toHaveAttribute('placeholder', 'məs. Dolu');
    expect(name).toHaveAttribute('maxLength', '120');
    expect(within(dialog).getAllByRole('textbox')).toHaveLength(1);
    expect(within(dialog).getByText(t('registry.form.createNote'))).toBeInTheDocument();
    // Fewer than five children: the 420 card at every width (P:4229).
    expect(dialog.className).toContain('max-w-[420px]');
    expect(dialog.className).not.toContain('880px');
    for (const [value, open] of [
      ['', false],
      ['D', false],
      [' D ', false],
      ['0', false],
      ['Do', false],
      ['12', false],
      ['Dol', true],
      ['1,5', true],
    ] as const) {
      await user.clear(name);
      if (value) await user.type(name, value);
      if (open) expect(add).toBeEnabled();
      else expect(add).toBeDisabled();
    }
  });

  test('I-13 (Q203 a): « Su basması » is saved trimmed for the orchard, appended «istifadəçi əlavəsi», one POST', async () => {
    const posts = recordRequests('POST', '/v1/loss-reasons');
    const { user, table, name, add } = await openCreate();
    await user.type(name, ' Su basması ');
    await slowDoubleClick(add);
    expect(await screen.findByText('Yadda saxlanıldı')).toBeInTheDocument();
    expect(posts).toHaveLength(1);
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await waitFor(() => expect(names(table).at(-1)).toBe('Su basması'));
    expect(within(rowOf(table, 'Su basması')).getAllByRole('cell')[1]).toHaveTextContent(
      'istifadəçi əlavəsi',
    );
    expect(db.lossReasons.find((reason) => reason.name === 'Su basması')?.farmId).toBe('f1');
  });

  test('I-14, I-15 (Q211 a, Q215 a): a folded duplicate of any reason of the orchard, off ones too, keeps the modal with the field error', async () => {
    const { user, dialog, name, add } = await openCreate();
    const before = db.lossReasons.length;
    for (const typed of [
      'quruma',
      'QURUMA',
      ' Quruma ',
      'ŞAXTA / DOLU',
      'şaxta / dolu',
      'MEXANIKI ZƏDƏ',
      'MEXANİKİ zədə',
      'külək',
      'Dolu',
      'dolu',
    ]) {
      await user.clear(name);
      await user.type(name, typed);
      await user.click(add);
      expect(
        await within(dialog).findByText(
          `«${typed.trim()}» səbəbi artıq var (söndürülübsə açarla yandırın).`,
        ),
      ).toBeInTheDocument();
      expect(dialog).toBeInTheDocument();
    }
    expect(db.lossReasons).toHaveLength(before);
    await user.type(name, 'z');
    expect(within(dialog).queryByText(/səbəbi artıq var/)).toBeNull();
  });

  test('I-14: a failed create keeps the modal and toasts the error', async () => {
    server.use(http.post(`${env.apiBaseUrl}/v1/loss-reasons`, down));
    const { user, dialog, name, add } = await openCreate();
    await user.type(name, 'Su basması');
    await user.click(add);
    expect(await screen.findByText(t('common.errors.unavailable'))).toBeInTheDocument();
    expect(dialog).toBeInTheDocument();
    await waitFor(() => expect(add).toBeEnabled());
  });
});

describe('step 5: edit and delete', () => {
  test('I-16, I-17: the pencil edit: prefilled, edit note, «Sil», 420 card; an unchanged save toasts «Külək yeniləndi»; empty is grey', async () => {
    const { user, form, name, save } = await openEdit('Külək');
    expect(name).toHaveValue('Külək');
    expect(within(form).getByText(t('registry.form.editNote'))).toBeInTheDocument();
    expect(
      within(form).getByRole('button', { name: t('common.actions.delete') }),
    ).toBeInTheDocument();
    expect(form.className).not.toContain('880px');
    await user.clear(name);
    expect(save).toBeDisabled();
    await user.type(name, 'Külək');
    await user.click(save);
    expect(
      await screen.findByText(t('registry.toast.updated', { name: 'Külək' })),
    ).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  test('I-17 (Q212 a): a case-only rename saves; a rename onto a base or another user reason keeps the modal with the field error', async () => {
    const { user, table, form, name, save } = await openEdit('Külək');
    for (const typed of ['quruma', 'Dolu']) {
      await user.clear(name);
      await user.type(name, typed);
      await user.click(save);
      expect(await within(form).findByText(`«${typed}» səbəbi artıq var.`)).toBeInTheDocument();
    }
    await user.clear(name);
    await user.type(name, 'KÜLƏK');
    await user.click(save);
    expect(
      await screen.findByText(t('registry.toast.updated', { name: 'KÜLƏK' })),
    ).toBeInTheDocument();
    await waitFor(() => expect(names(table)).toContain('KÜLƏK'));
  });

  test("I-18, I-19 (Q213 a): the delete counts this orchard's loss records only, warns, deletes once", async () => {
    db.lossReasons = [
      ...db.lossReasons,
      userLossReason('f1', 'Su basması'),
      userLossReason('f2', 'Su basması'),
    ];
    // One Quba record (e2, f1k1) and one Şamaxı record (e8, f2k1) with that reason.
    db.losses = [...db.losses, lossRecord('e2', 'Su basması'), lossRecord('e8', 'Su basması')];
    const deletes = recordRequests('DELETE', '/v1/loss-reasons/');
    const { user, form } = await openEdit('Su basması');
    await user.click(within(form).getByRole('button', { name: t('common.actions.delete') }));
    const dialog = await screen.findByRole('dialog', { name: t('registry.delete.title') });
    expect(dialog).toHaveTextContent('Su basması — İtki səbəbləri siyahısından silinəcək.');
    expect(
      await within(dialog).findByText(
        'Bu qeydlə bağlı 1 itki qeydi var — silinsə tarixçə köhnə adla qalır (kağız-dəftər prinsipi).',
      ),
    ).toBeInTheDocument();
    // The Escape pin («keeps it») left with CF1b: a plain confirm closes on Escape (owner Q710 a, cf1ConfirmFrame.test).
    await slowDoubleClick(within(dialog).getByRole('button', { name: t('common.actions.delete') }));
    expect(
      await screen.findByText(t('registry.toast.deleted', { name: 'Su basması' })),
    ).toBeInTheDocument();
    expect(deletes).toHaveLength(1);
    // Şamaxı keeps its own row; the loss records keep the text (P:13648).
    expect(
      db.lossReasons.filter((reason) => reason.name === 'Su basması').map((r) => r.farmId),
    ).toEqual(['f2']);
    expect(db.losses.filter((loss) => loss.reason === 'Su basması')).toHaveLength(2);
  });

  test('I-18: a reason no loss record uses is free', async () => {
    const { user, form } = await openEdit('Külək');
    await user.click(within(form).getByRole('button', { name: t('common.actions.delete') }));
    const dialog = await screen.findByRole('dialog', { name: t('registry.delete.title') });
    expect(await within(dialog).findByText(t('registry.delete.free'))).toBeInTheDocument();
  });

  test('I-19: a failed delete keeps the dialog and toasts the error', async () => {
    server.use(http.delete(`${env.apiBaseUrl}/v1/loss-reasons/:id`, down));
    const { user, form } = await openEdit('Külək');
    await user.click(within(form).getByRole('button', { name: t('common.actions.delete') }));
    const dialog = await screen.findByRole('dialog', { name: t('registry.delete.title') });
    await within(dialog).findByText(t('registry.delete.free'));
    await user.click(within(dialog).getByRole('button', { name: t('common.actions.delete') }));
    expect(await screen.findByText(t('common.errors.unavailable'))).toBeInTheDocument();
    expect(dialog).toBeInTheDocument();
    expect(db.lossReasons.some((reason) => reason.name === 'Külək')).toBe(true);
  });
});

describe('step 6: status switch and the tree-loss reader', () => {
  test('I-9, I-10 (Q210 a): a base reason is switched off with a confirm, dims and leaves the tree-loss list; back on in one click', async () => {
    const patches = recordRequests('PATCH', '/v1/loss-reasons/');
    const { user, table, router } = await openLosses();
    await user.click(within(rowOf(table, 'Quruma')).getByRole('switch'));
    const confirm = await screen.findByRole('dialog', {
      name: t('registry.deactivate.title', { name: 'Quruma' }),
    });
    await user.click(
      within(confirm).getByRole('button', { name: t('registry.deactivate.confirm') }),
    );
    expect(await screen.findByText('Quruma — deaktiv edildi')).toBeInTheDocument();
    await waitFor(() => expect(rowOf(table, 'Quruma')).toHaveClass('opacity-50'));
    expect(
      db.lossReasons.find((r) => r.farmId === 'f2' && r.systemKey === 'DRIED_OUT')?.active,
    ).toBe(true);

    await router.navigate(`${MODULE_PATHS.plantings}?parcel=f1k1`);
    const loss = await lossDialogReasons(user);
    expect(loss.options()).toEqual([
      'Məhsuldar deyil — çıxarıldı',
      'Zərərverici / xəstəlik',
      'Mexaniki zədə',
      'Şaxta / dolu',
      'Külək',
      t('plantings.lossDialog.otherReason'),
    ]);
    // The first active reason is the default (P:13611); the picker's value is its row id (BW8f3 D-f1).
    expect(loss.select).toHaveValue('lr-f1-unproductive_removed');
    await user.click(
      within(loss.dialog).getByRole('button', { name: t('plantings.lossDialog.cancel') }),
    );

    await router.navigate(lossesPath);
    const again = await screen.findByRole('table');
    await waitFor(() => expect(rowOf(again, 'Quruma')).toHaveClass('opacity-50'));
    await slowDoubleClick(within(rowOf(again, 'Quruma')).getByRole('switch'));
    expect(await screen.findByText('Quruma — aktivləşdirildi')).toBeInTheDocument();
    expect(patches).toHaveLength(2);
  });

  test('I-10: a rename and a delete reach the tree-loss list', async () => {
    const { user, router, name, save } = await openEdit('Külək');
    await user.clear(name);
    await user.type(name, 'Külək 2');
    await user.click(save);
    expect(
      await screen.findByText(t('registry.toast.updated', { name: 'Külək 2' })),
    ).toBeInTheDocument();
    await router.navigate(`${MODULE_PATHS.plantings}?parcel=f1k1`);
    const loss = await lossDialogReasons(user);
    expect(loss.options()).toContain('Külək 2');
    expect(loss.options()).not.toContain('Külək');
    expect(loss.options()).not.toContain('Dolu');
  });

  test('a reason typed in the tree-loss dialog joins the tab; a folded match of an off reason is refused (Q272, BW8f3)', async () => {
    seed();
    signInAs('sahib@shoomla.az');
    const { user, router } = renderApp(`${MODULE_PATHS.plantings}?parcel=f1k1`);
    for (const typed of ['Su basması test', 'dolu']) {
      const loss = await lossDialogReasons(user);
      await user.selectOptions(loss.select, t('plantings.lossDialog.otherReason'));
      await user.type(
        within(loss.dialog).getByPlaceholderText(t('plantings.lossDialog.otherReasonPlaceholder')),
        typed,
      );
      await user.type(within(loss.dialog).getByLabelText(t('plantings.lossDialog.qty')), '1');
      await user.click(
        within(loss.dialog).getByRole('button', { name: t('plantings.lossDialog.submit') }),
      );
      if (typed === 'dolu') {
        // The backend refuses a written reason equal to a switched-off one (422 3.10.5-fk): a field error, no loss.
        expect(
          await within(loss.dialog).findByText(t('plantings.lossDialog.reasonOff')),
        ).toBeInTheDocument();
        await user.click(
          within(loss.dialog).getByRole('button', { name: t('plantings.lossDialog.cancel') }),
        );
        // The typed form asks first (owner Q717 a, Q720 a, slice OB9b).
        await user.click(await screen.findByRole('button', { name: 'Bəli, bağla' }));
      }
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    }
    // No twin of the off «Dolu», and no loss names it.
    expect(
      db.lossReasons.filter((r) => r.farmId === 'f1' && r.name.toLowerCase() === 'dolu'),
    ).toHaveLength(1);
    expect(db.losses.at(-1)?.reason).toBe('Su basması test');
    await router.navigate(lossesPath);
    const table = await screen.findByRole('table');
    await waitFor(() => expect(names(table)).toContain('Su basması test'));
    expect(within(rowOf(table, 'Su basması test')).getAllByRole('cell')[1]).toHaveTextContent(
      'istifadəçi əlavəsi',
    );
  });
});
