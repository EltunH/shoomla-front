import { QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StrictMode, useState, type ReactNode } from 'react';
import type { FarmSummary } from '@/features/auth';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { CopyRolesDialog } from '@/features/registry/components/CopyRolesDialog';
import { createQueryClient } from '@/shared/api';
import { ROUTES } from '@/shared/config/routes';
import { ConfirmDialog, Modal } from '@/shared/ui';
import { renderApp, signInAs } from './renderApp';

// Fix slice CF1F (gate docs/inventory/gates/cf1-confirm-frame.md round 1). G-1: a confirm whose opener was not focused
// (a click that does not move focus: Safari / Firefox on macOS, a dispatched click) returned focus to the opener of an
// older, unrelated modal (`Modal` module-level `lastOpener`, never cleared). G-4: a confirm with an input field closed
// on Escape and lost the picked value.

/** No focus change: as a Safari / Firefox macOS button click, or the gate's dispatched click. */
const clickNoFocus = (el: HTMLElement) => fireEvent.click(el);
const noDialog = () => waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

function DetailAndSwitch({ late = false }: { late?: boolean }) {
  const [detail, setDetail] = useState(false);
  const [ask, setAsk] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setDetail(true)}>
        Aaf
      </button>
      <button
        type="button"
        onClick={() => (late ? setTimeout(() => setAsk(true), 0) : setAsk(true))}
      >
        Açar
      </button>
      <Modal open={detail} onOpenChange={setDetail} title="Detal">
        <p>Detal mətni</p>
      </Modal>
      <ConfirmDialog
        open={ask}
        onOpenChange={setAsk}
        title="Sual?"
        confirmLabel="Bəli"
        onConfirm={() => undefined}
      >
        <p>Mətn</p>
      </ConfirmDialog>
    </>
  );
}

/** Party A's detail opened by keyboard and closed: its opener is the last one a modal had. */
async function openAndCloseDetailA(user: ReturnType<typeof userEvent.setup>) {
  screen.getByRole('button', { name: 'Aaf' }).focus();
  await user.keyboard('{Enter}');
  await screen.findByRole('dialog');
  await user.keyboard('{Escape}');
  await noDialog();
}

test('CF1F-1 (G-1): a plain confirm opened by a click that does not focus returns focus to that opener', async () => {
  const user = userEvent.setup();
  render(<DetailAndSwitch />);
  await openAndCloseDetailA(user);
  const opener = screen.getByRole('button', { name: 'Açar' });
  clickNoFocus(opener);
  await screen.findByRole('dialog');
  await user.keyboard('{Escape}');
  await noDialog();
  await waitFor(() => expect(opener).toHaveFocus());
});

test('CF1F-2 (G-1): a confirm with no opener at all does not focus an older modal’s opener', async () => {
  const user = userEvent.setup();
  render(<DetailAndSwitch late />);
  await openAndCloseDetailA(user);
  clickNoFocus(screen.getByRole('button', { name: 'Açar' }));
  await screen.findByRole('dialog');
  await user.keyboard('{Escape}');
  await noDialog();
  // Give the close focus its tick, then: nothing stale.
  await new Promise((resolve) => setTimeout(resolve, 20));
  expect(screen.getByRole('button', { name: 'Aaf' })).not.toHaveFocus();
});

type Step = 'none' | 'A' | 'B' | 'delete';
/** `mounts`: the detail and the delete mount only while open (`PartyDetailDialog` / `DeletePartyDialog` return null). */
function PartyLike({ mounts = false }: { mounts?: boolean }) {
  const [step, setStep] = useState<Step>('none');
  const close = (open: boolean) => !open && setStep('none');
  if (mounts)
    return (
      <>
        <button type="button" onClick={() => setStep('B')}>
          Araz Market ASC
        </button>
        {step === 'B' && (
          <Modal open onOpenChange={close} title="Tərəf">
            <button type="button" onClick={() => setStep('delete')}>
              Sil
            </button>
          </Modal>
        )}
        {step === 'delete' && (
          <ConfirmDialog
            open
            onOpenChange={close}
            title="Silinsin?"
            confirmLabel="Sil"
            onConfirm={() => undefined}
          >
            <p>Mətn</p>
          </ConfirmDialog>
        )}
      </>
    );
  return (
    <>
      <button type="button" onClick={() => setStep('A')}>
        Aaf Meyvə MMC
      </button>
      <button type="button" onClick={() => setStep('B')}>
        Araz Market ASC
      </button>
      <Modal open={step === 'A' || step === 'B'} onOpenChange={close} title="Tərəf">
        <button type="button" onClick={() => setStep('delete')}>
          Sil
        </button>
      </Modal>
      <ConfirmDialog
        open={step === 'delete'}
        onOpenChange={close}
        title="Silinsin?"
        confirmLabel="Sil"
        onConfirm={() => undefined}
      >
        <p>Mətn</p>
      </ConfirmDialog>
    </>
  );
}

test('CF1F-3 (G-1): a delete that replaced B’s detail returns focus to B’s row, not to A’s (gate repro)', async () => {
  const user = userEvent.setup();
  render(<PartyLike />);
  screen.getByRole('button', { name: 'Aaf Meyvə MMC' }).focus();
  await user.keyboard('{Enter}');
  await screen.findByRole('dialog');
  await user.keyboard('{Escape}');
  await noDialog();
  const rowB = screen.getByRole('button', { name: 'Araz Market ASC' });
  clickNoFocus(rowB);
  clickNoFocus(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Sil' }));
  await screen.findByRole('heading', { name: 'Silinsin?' });
  await user.keyboard('{Escape}');
  await noDialog();
  await waitFor(() => expect(rowB).toHaveFocus());
});

test('CF1F-4 (G-1): the intended fallback holds with focusing clicks (keyboard detail, clicked «Sil»)', async () => {
  const user = userEvent.setup();
  render(<PartyLike />);
  const rowB = screen.getByRole('button', { name: 'Araz Market ASC' });
  rowB.focus();
  await user.keyboard('{Enter}');
  await user.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Sil' }));
  await screen.findByRole('heading', { name: 'Silinsin?' });
  await user.click(screen.getByRole('button', { name: 'Ləğv et' }));
  await noDialog();
  await waitFor(() => expect(rowB).toHaveFocus());
});

test('CF1F-7 (G-1): the same under StrictMode (the dev app): its effect re-run must not wipe the handed opener', async () => {
  const user = userEvent.setup();
  render(
    <StrictMode>
      <PartyLike mounts />
    </StrictMode>,
  );
  const rowB = screen.getByRole('button', { name: 'Araz Market ASC' });
  await user.click(rowB);
  await user.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Sil' }));
  await screen.findByRole('heading', { name: 'Silinsin?' });
  await user.keyboard('{Escape}');
  await noDialog();
  await waitFor(() => expect(rowB).toHaveFocus());
});

const withQuery = (ui: ReactNode) =>
  render(<QueryClientProvider client={createQueryClient()}>{ui}</QueryClientProvider>);

test('CF1F-5 (G-4, C22; OB4 Q717 a): a typed leave date asks on Escape; «Formaya qayıt» keeps the date', async () => {
  useFarmScopeStore.setState({ selection: 'f1' });
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(ROUTES.registryTab('staff'));
  const [toggle] = await screen.findAllByRole('switch', { name: 'Rauf Hüseynov — aktivlik' });
  await user.click(toggle!);
  const dialog = await screen.findByRole('dialog', { name: '«Rauf Hüseynov» deaktiv edilsin?' });
  const date = within(dialog).getByLabelText(/^İşdən çıxma tarixi/);
  await user.type(date, '2026-10-20');
  await user.keyboard('{Escape}');
  await user.click(await screen.findByRole('button', { name: 'Formaya qayıt' }));
  await waitFor(() =>
    expect(screen.getByRole('dialog', { name: '«Rauf Hüseynov» deaktiv edilsin?' })).toBe(dialog),
  );
  expect(date).toHaveValue('2026-10-20');
});

test('CF1F-6 (G-4, C15; OB4 Q717 a): a picked orchard asks on Escape and stays picked', async () => {
  const user = userEvent.setup();
  const onClose = vi.fn();
  const farm = { id: 'f1', name: 'Quba Bağı', status: 'ACTIVE' } as FarmSummary;
  const other = { id: 'f2', name: 'Sezon Bağı', status: 'ACTIVE' } as FarmSummary;
  withQuery(<CopyRolesDialog farm={farm} sources={[other]} onClose={onClose} />);
  const select = within(await screen.findByRole('dialog')).getByRole('combobox');
  await user.selectOptions(select, 'f2');
  await user.keyboard('{Escape}');
  expect(
    await screen.findByRole('dialog', { name: 'Yazdıqlarınız yadda saxlanmayıb. Bağlansın?' }),
  ).toBeInTheDocument();
  expect(onClose).not.toHaveBeenCalled();
  expect(select).toHaveValue('f2');
});
