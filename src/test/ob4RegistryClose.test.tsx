import { QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import i18n from 'i18next';
import type { ReactNode } from 'react';
import { createSessionBridge, useMeQuery, type FarmSummary } from '@/features/auth';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { CopyRolesDialog } from '@/features/registry/components/CopyRolesDialog';
import { FinCategoryFormDialog } from '@/features/registry/components/FinCategoryFormDialog';
import { LossReasonFormDialog } from '@/features/registry/components/LossReasonFormDialog';
import { MaterialFormDialog } from '@/features/registry/components/MaterialFormDialog';
import { NewRoleDialog } from '@/features/registry/components/NewRoleDialog';
import { PartyFormDialog } from '@/features/registry/components/PartyFormDialog';
import { ProductCategoryFormDialog } from '@/features/registry/components/ProductCategoryFormDialog';
import { ProductFormDialog } from '@/features/registry/components/ProductFormDialog';
import { StaffFormDialog } from '@/features/registry/components/StaffFormDialog';
import { TaskTypeFormDialog } from '@/features/registry/components/TaskTypeFormDialog';
import { UnitFormDialog } from '@/features/registry/components/UnitFormDialog';
import { UserFormDialog } from '@/features/registry/components/UserFormDialog';
import { VarietyFormDialog } from '@/features/registry/components/VarietyFormDialog';
import { WorkerCategoryFormDialog } from '@/features/registry/components/WorkerCategoryFormDialog';
import type { LossReason } from '@/features/registry/types';
import { STAMP } from '@/mocks/fixtures';
import { configureApiAuth, createQueryClient } from '@/shared/api';
import { ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { holdRequests } from './requests';

// Slice OB4 (docs/inventory/drafts/ob4-registry.md, owner Q717 a, Q720 a, Q722 a): the registry dialogs close on
// Escape, an outside click, × and the footer cancel; a changed form asks first; nothing closes while a request runs.

const t = i18n.t.bind(i18n);
const ASK = 'Yazdıqlarınız yadda saxlanmayıb. Bağlansın?';
const BACK = 'Formaya qayıt';
const YES = 'Bəli, bağla';
const ask = () => screen.queryByRole('dialog', { name: ASK });
/** The form under the ask is aria-hidden: found by its title. */
const formOf = (title: string) =>
  screen.getByText(title, { selector: 'h2' }).closest<HTMLElement>('[role="dialog"]')!;

function show(ui: (onClose: () => void) => ReactNode) {
  useFarmScopeStore.setState({ selection: 'f1' });
  signInAs('sahib@shoomla.az');
  configureApiAuth(createSessionBridge(() => undefined));
  const onClose = vi.fn();
  function Ready({ children }: { children: ReactNode }) {
    return useMeQuery().data ? children : null;
  }
  render(
    <QueryClientProvider client={createQueryClient()}>
      <Ready>{ui(onClose)}</Ready>
    </QueryClientProvider>,
  );
  return { user: userEvent.setup(), onClose };
}

const lossRow: LossReason = {
  id: 'lr-ob4',
  createdAt: STAMP,
  farmId: 'f1',
  name: 'Külək',
  systemKey: null,
  active: true,
  updatedAt: STAMP,
};

const FORMS: [string, string, (onClose: () => void) => ReactNode][] = [
  [
    'FinCategoryFormDialog',
    'Yeni maliyyə kateqoriyası',
    (c) => <FinCategoryFormDialog row={null} onClose={c} />,
  ],
  [
    'LossReasonFormDialog',
    'Yeni itki səbəbi',
    (c) => <LossReasonFormDialog row={null} onClose={c} />,
  ],
  ['MaterialFormDialog', 'Yeni material', (c) => <MaterialFormDialog row={null} onClose={c} />],
  ['NewRoleDialog', t('registry.roles.add'), (c) => <NewRoleDialog withBase={false} onClose={c} />],
  [
    'ProductCategoryFormDialog',
    'Məhsul kateqoriyası',
    (c) => <ProductCategoryFormDialog row={null} onClose={c} />,
  ],
  ['ProductFormDialog', 'Yeni məhsul', (c) => <ProductFormDialog row={null} onClose={c} />],
  ['StaffFormDialog', 'Yeni işçi', (c) => <StaffFormDialog row={null} onClose={c} />],
  [
    'TaskTypeFormDialog',
    'Yeni əməliyyat növü',
    (c) => <TaskTypeFormDialog row={null} onClose={c} />,
  ],
  ['UnitFormDialog', 'Yeni vahid', (c) => <UnitFormDialog row={null} onClose={c} />],
  [
    'UserFormDialog',
    t('registry.users.form.newTitle'),
    (c) => <UserFormDialog row={null} onClose={c} />,
  ],
  ['VarietyFormDialog', 'Yeni sort', (c) => <VarietyFormDialog row={null} onClose={c} />],
  [
    'WorkerCategoryFormDialog',
    'Yeni işçi kateqoriyası',
    (c) => <WorkerCategoryFormDialog row={null} onClose={c} />,
  ],
];

describe.each(FORMS)('%s (OB4-C)', (_name, title, ui) => {
  test('OB4-C1: a clean form closes at once on Escape', async () => {
    const { user, onClose } = show(ui);
    await screen.findByText(title, { selector: 'h2' });
    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(ask()).toBeNull();
  });

  test('OB4-C2..C5: typed, Escape and «Ləğv et» ask; «Formaya qayıt» keeps the text; «Bəli, bağla» closes', async () => {
    const { user, onClose } = show(ui);
    await screen.findByText(title, { selector: 'h2' });
    const field = within(formOf(title)).getAllByRole('textbox')[0]!;
    await user.type(field, 'Ab');
    await user.keyboard('{Escape}');
    expect(await screen.findByRole('dialog', { name: ASK })).toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: BACK }));
    await waitFor(() => expect(ask()).toBeNull());
    expect(field).toHaveValue('Ab');
    await user.click(
      within(formOf(title)).getByRole('button', { name: t('common.actions.cancel') }),
    );
    expect(await screen.findByRole('dialog', { name: ASK })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: YES }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

test('OB4-C6 (Q722 a): a prefilled edit closes at once untouched and after a change typed back', async () => {
  const title = t('registry.catalog.editTitle.losses');
  const { user, onClose } = show((c) => <LossReasonFormDialog row={lossRow} onClose={c} />);
  await screen.findByText(title, { selector: 'h2' });
  await user.keyboard('{Escape}');
  expect(onClose).toHaveBeenCalledTimes(1);
  const field = within(formOf(title)).getAllByRole('textbox')[0]!;
  await user.type(field, 'x');
  await user.type(field, '{Backspace}');
  await user.keyboard('{Escape}');
  expect(onClose).toHaveBeenCalledTimes(2);
  expect(ask()).toBeNull();
});

test('OB4-C7: a running save keeps the form on Escape and asks nothing', async () => {
  const release = holdRequests('post', '/v1/units');
  const { user, onClose } = show((c) => <UnitFormDialog row={null} onClose={c} />);
  await screen.findByText('Yeni vahid', { selector: 'h2' });
  const form = formOf('Yeni vahid');
  const [name, short] = within(form).getAllByRole('textbox');
  await user.type(name!, 'Qutu');
  await user.type(short!, 'qt');
  await user.click(within(form).getByRole('button', { name: t('common.actions.add') }));
  await waitFor(() =>
    expect(within(form).getByRole('button', { name: t('common.actions.cancel') })).toBeDisabled(),
  );
  await user.keyboard('{Escape}');
  expect(onClose).not.toHaveBeenCalled();
  expect(ask()).toBeNull();
  release();
});

describe('PartyFormDialog (OB4-P)', () => {
  const title = 'Yeni müştəri';
  const party = (onOpenChange: (open: boolean) => void) => (
    <PartyFormDialog
      open
      onOpenChange={onOpenChange}
      type="CUSTOMER"
      farmId="f1"
      party={null}
      canDelete={false}
      onDelete={() => undefined}
    />
  );

  test('OB4-P1: a clean form closes at once on Escape and on «Ləğv et»', async () => {
    const { user, onClose } = show((c) => party((open) => !open && c()));
    await screen.findByText(title, { selector: 'h2' });
    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(1);
    await user.click(
      within(formOf(title)).getByRole('button', { name: t('common.actions.cancel') }),
    );
    expect(onClose).toHaveBeenCalledTimes(2);
    expect(ask()).toBeNull();
  });

  test('OB4-P2..P4: typed, Escape and «Ləğv et» ask; «Formaya qayıt» keeps; «Bəli, bağla» closes', async () => {
    const { user, onClose } = show((c) => party((open) => !open && c()));
    await screen.findByText(title, { selector: 'h2' });
    const field = within(formOf(title)).getAllByRole('textbox')[0]!;
    await user.type(field, 'Ab');
    await user.keyboard('{Escape}');
    expect(await screen.findByRole('dialog', { name: ASK })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: BACK }));
    await waitFor(() => expect(ask()).toBeNull());
    expect(field).toHaveValue('Ab');
    expect(onClose).not.toHaveBeenCalled();
    await user.click(
      within(formOf(title)).getByRole('button', { name: t('common.actions.cancel') }),
    );
    expect(await screen.findByRole('dialog', { name: ASK })).toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: YES }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  test('OB4-P5: a running save keeps the form on Escape', async () => {
    const release = holdRequests('post', '/v1/parties');
    const { user, onClose } = show((c) => party((open) => !open && c()));
    await screen.findByText(title, { selector: 'h2' });
    const form = formOf(title);
    await user.type(within(form).getAllByRole('textbox')[0]!, 'Kənan Əliyev');
    await user.click(within(form).getByRole('button', { name: t('common.actions.add') }));
    await waitFor(() =>
      expect(within(form).getByRole('button', { name: t('common.actions.cancel') })).toBeDisabled(),
    );
    await user.keyboard('{Escape}');
    expect(onClose).not.toHaveBeenCalled();
    expect(ask()).toBeNull();
    release();
  });
});

describe('CopyRolesDialog (OB4-R)', () => {
  const farm = { id: 'f1', name: 'Quba Bağı', status: 'ACTIVE' } as FarmSummary;
  const other = { id: 'f2', name: 'Sezon Bağı', status: 'ACTIVE' } as FarmSummary;
  const copy = (c: () => void) => <CopyRolesDialog farm={farm} sources={[other]} onClose={c} />;

  test('OB4-R1: nothing picked, Escape closes at once', async () => {
    const { user, onClose } = show(copy);
    await screen.findByRole('dialog');
    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  test('OB4-R2: a picked orchard asks on Escape; «Formaya qayıt» keeps it; «Bəli, bağla» closes', async () => {
    const { user, onClose } = show(copy);
    const select = within(await screen.findByRole('dialog')).getByRole('combobox');
    await user.selectOptions(select, 'f2');
    await user.keyboard('{Escape}');
    expect(await screen.findByRole('dialog', { name: ASK })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: BACK }));
    await waitFor(() => expect(ask()).toBeNull());
    expect(select).toHaveValue('f2');
    expect(onClose).not.toHaveBeenCalled();
    await user.keyboard('{Escape}');
    await user.click(await screen.findByRole('button', { name: YES }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

async function openStaffTab() {
  useFarmScopeStore.setState({ selection: 'f1' });
  signInAs('sahib@shoomla.az');
  const rendered = renderApp(ROUTES.registryTab('staff'));
  await screen.findByRole('table');
  return rendered;
}

describe('StaffStatusCell leave confirm (OB4-S)', () => {
  const LEAVE = '«Rauf Hüseynov» deaktiv edilsin?';
  const openLeave = async () => {
    const { user } = await openStaffTab();
    const [toggle] = await screen.findAllByRole('switch', { name: 'Rauf Hüseynov — aktivlik' });
    await user.click(toggle!);
    return { user, dialog: await screen.findByRole('dialog', { name: LEAVE }) };
  };

  test('OB4-S1: no date typed, Escape closes at once', async () => {
    const { user } = await openLeave();
    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog', { name: LEAVE })).toBeNull());
    expect(ask()).toBeNull();
  });

  test('OB4-S2: a typed date asks on Escape; «Formaya qayıt» keeps it', async () => {
    const { user, dialog } = await openLeave();
    const date = within(dialog).getByLabelText(/^İşdən çıxma tarixi/);
    await user.type(date, '2026-10-20');
    await user.keyboard('{Escape}');
    expect(await screen.findByRole('dialog', { name: ASK })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: BACK }));
    await waitFor(() => expect(ask()).toBeNull());
    expect(screen.getByRole('dialog', { name: LEAVE })).toBe(dialog);
    expect(date).toHaveValue('2026-10-20');
  });
});

describe('KassaPermissionDialog (OB4-K)', () => {
  const KASSA = 'Kassa icazəsi';
  const HINT = 'Kassa icazəsi — kim pul verə / qəbul edə bilər';
  const openKassa = async () => {
    const { user } = await openStaffTab();
    await user.click(raufKassa(await screen.findAllByRole('button', { name: HINT })));
    return { user, dialog: await screen.findByRole('dialog', { name: KASSA }) };
  };
  const raufKassa = (buttons: HTMLElement[]) =>
    buttons.find((item) => item.closest('tr')?.textContent.includes('Rauf Hüseynov'))!;

  test('OB4-K1: Escape closes; «Bağla» closes', async () => {
    const { user } = await openKassa();
    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog', { name: KASSA })).toBeNull());
    await user.click(raufKassa(screen.getAllByRole('button', { name: HINT })));
    const dialog = await screen.findByRole('dialog', { name: KASSA });
    await user.click(within(dialog).getByRole('button', { name: t('registry.kassa.close') }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: KASSA })).toBeNull());
    expect(ask()).toBeNull();
  });

  test('OB4-K2: while a switch saves, «Bağla» and Escape keep the dialog', async () => {
    const release = holdRequests('put', '/v1/employees/:id/cash-permission');
    const { user, dialog } = await openKassa();
    // Rauf Hüseynov pays out but does not receive (registryKassaRs3a): granting is one click, no confirm.
    await user.click(within(dialog).getByRole('switch', { name: 'Pul qəbul edir' }));
    await user.click(within(dialog).getByRole('button', { name: t('registry.kassa.close') }));
    await user.keyboard('{Escape}');
    expect(screen.getByRole('dialog', { name: KASSA })).toBe(dialog);
    release();
  });
});

test('OB4-RP1: the role permissions modal closes on Escape and on an outside click', async () => {
  signInAs('sahib@shoomla.az');
  useFarmScopeStore.setState({ selection: 'f1' });
  const { user } = renderApp(ROUTES.registryTab('users'));
  const MODAL = 'Rol icazələri — Operator';
  const openIt = async () => {
    await user.click(
      await screen.findByRole('button', { name: 'Rolun icazələrini redaktə et: Operator' }),
    );
    return screen.findByRole('dialog', { name: MODAL });
  };
  await openIt();
  await user.keyboard('{Escape}');
  await waitFor(() => expect(screen.queryByRole('dialog', { name: MODAL })).toBeNull());
  const dialog = await openIt();
  fireEvent.pointerDown(dialog.parentElement!);
  fireEvent.click(dialog.parentElement!);
  await waitFor(() => expect(screen.queryByRole('dialog', { name: MODAL })).toBeNull());
});
