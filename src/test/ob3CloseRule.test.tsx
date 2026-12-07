import { QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import i18n from 'i18next';
import { useState, type ReactNode } from 'react';
import { CatalogFormModal } from '@/features/registry/components/CatalogFormModal';
import { createQueryClient } from '@/shared/api';
import {
  Button,
  ConfirmDialog,
  DialogClose,
  Drawer,
  ImportModal,
  Modal,
  type ImportDryRun,
} from '@/shared/ui';

// Slice OB3 (docs/inventory/drafts/ob3-close-shared.md, owner Q717 a, Q720 a / Q721 a / Q722 a): every dialog closes on
// Escape, an outside click and ×; a dirty form asks first; nothing closes while a request runs.

const ASK = 'Yazdıqlarınız yadda saxlanmayıb. Bağlansın?';
const BACK = 'Formaya qayıt';
const YES = 'Bəli, bağla';

/** Every open dialog, the ones Radix hides from the accessibility tree under a newer one too. */
const dialogs = () => [...document.querySelectorAll('[role="dialog"]')];
const ask = () => screen.queryByRole('dialog', { name: ASK });
// Under the ask Radix hides the form (aria-hidden), and a hidden drawer loses its accessible name: found by its title.
const form = () =>
  screen.getByText('Forma', { selector: 'h2' }).closest<HTMLElement>('[role="dialog"]')!;

type Shell = { dirty?: boolean; busy?: boolean; dismissible?: boolean; closeOnEscape?: boolean };

function Harness({
  kind,
  onOpenChange,
  ...shell
}: Shell & { kind: 'modal' | 'drawer'; onOpenChange?: (open: boolean) => void }) {
  const [open, setOpen] = useState(true);
  const change = (next: boolean) => {
    onOpenChange?.(next);
    setOpen(next);
  };
  const footer = (
    <DialogClose asChild>
      <Button variant="secondary">İmtina</Button>
    </DialogClose>
  );
  const body = <input aria-label="Ad" />;
  return kind === 'modal' ? (
    <Modal open={open} onOpenChange={change} title="Forma" footer={footer} {...shell}>
      {body}
    </Modal>
  ) : (
    <Drawer open={open} onOpenChange={change} title="Forma" footer={footer} {...shell}>
      {body}
    </Drawer>
  );
}

const show = (kind: 'modal' | 'drawer', shell: Shell = {}) => {
  const onOpenChange = vi.fn();
  render(<Harness kind={kind} onOpenChange={onOpenChange} {...shell} />);
  return { user: userEvent.setup(), onOpenChange };
};
/** The dimmed overlay: the Modal's card sits inside it, the Drawer's panel follows it. */
const clickOverlay = async (kind: 'modal' | 'drawer') =>
  userEvent
    .setup()
    .click(
      (kind === 'modal' ? form().parentElement : form().previousElementSibling) as HTMLElement,
    );
const closeButton = () => within(form()).getByRole('button', { name: 'Bağla', hidden: true });

describe.each(['modal', 'drawer'] as const)('%s', (kind) => {
  test('OB3-1..3 / 15 (T1, T8): a clean form closes at once on Escape, an outside click and ×', async () => {
    let { user, onOpenChange } = show(kind);
    await user.keyboard('{Escape}');
    expect(dialogs()).toHaveLength(0);
    expect(onOpenChange).toHaveBeenCalledWith(false);
    cleanup();

    ({ user, onOpenChange } = show(kind));
    await clickOverlay(kind);
    expect(dialogs()).toHaveLength(0);
    cleanup();

    ({ user, onOpenChange } = show(kind));
    await user.click(closeButton());
    expect(dialogs()).toHaveLength(0);
  });

  test('OB3-4..6 / 15 (T2, T9): a dirty form asks on Escape, an outside click and ×', async () => {
    const { user, onOpenChange } = show(kind, { dirty: true });
    await user.keyboard('{Escape}');
    expect(ask()).toBeInTheDocument();
    expect(within(ask()!).getByRole('button', { name: BACK })).toBeInTheDocument();
    expect(within(ask()!).getByRole('button', { name: YES })).toBeInTheDocument();
    expect(form()).toBeInTheDocument();
    await user.click(within(ask()!).getByRole('button', { name: BACK }));
    expect(ask()).toBeNull();

    await clickOverlay(kind);
    expect(ask()).toBeInTheDocument();
    await user.click(within(ask()!).getByRole('button', { name: BACK }));

    await user.click(closeButton());
    expect(ask()).toBeInTheDocument();
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  test('OB3-7 / 8 (T3): «Formaya qayıt» keeps the form and its input; «Bəli, bağla» closes both', async () => {
    const { user, onOpenChange } = show(kind, { dirty: true });
    await user.type(within(form()).getByRole('textbox', { name: 'Ad' }), 'Əli');
    await user.keyboard('{Escape}');
    await user.click(within(ask()!).getByRole('button', { name: BACK }));
    expect(ask()).toBeNull();
    expect(within(form()).getByRole('textbox', { name: 'Ad' })).toHaveValue('Əli');

    await user.keyboard('{Escape}');
    await user.click(within(ask()!).getByRole('button', { name: YES }));
    expect(dialogs()).toHaveLength(0);
    expect(onOpenChange).toHaveBeenCalledTimes(1);
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  test('OB3-9 / 10 (T4): Escape or a click outside the ask only closes the ask', async () => {
    const { user, onOpenChange } = show(kind, { dirty: true });
    await user.keyboard('{Escape}');
    await user.keyboard('{Escape}');
    expect(ask()).toBeNull();
    expect(form()).toBeInTheDocument();

    await user.keyboard('{Escape}');
    await user.click(ask()!.parentElement as HTMLElement);
    expect(ask()).toBeNull();
    expect(form()).toBeInTheDocument();
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  test('OB3-11 (T5): while busy nothing closes and nothing asks, clean or dirty', async () => {
    for (const dirty of [false, true]) {
      const { user, onOpenChange } = show(kind, { busy: true, dirty });
      await user.keyboard('{Escape}');
      await clickOverlay(kind);
      await user.click(closeButton());
      expect(ask()).toBeNull();
      expect(dialogs()).toHaveLength(1);
      expect(onOpenChange).not.toHaveBeenCalled();
      cleanup();
    }
  });

  test('OB3-12 / 13 (T6): the footer cancel in DialogClose closes a clean form and asks on a dirty one', async () => {
    let { user } = show(kind);
    await user.click(within(form()).getByRole('button', { name: 'İmtina' }));
    expect(dialogs()).toHaveLength(0);
    cleanup();

    ({ user } = show(kind, { dirty: true }));
    await user.click(within(form()).getByRole('button', { name: 'İmtina' }));
    expect(ask()).toBeInTheDocument();
    await user.click(within(ask()!).getByRole('button', { name: YES }));
    expect(dialogs()).toHaveLength(0);
  });

  test('OB3-14 (T7): closing the ask puts the focus back inside the form', async () => {
    const { user } = show(kind, { dirty: true });
    const field = within(form()).getByRole('textbox', { name: 'Ad' });
    await user.click(field);
    await user.keyboard('{Escape}');
    expect(within(ask()!).getByRole('button', { name: BACK })).toHaveFocus();
    await user.keyboard('{Escape}');
    await waitFor(() => expect(field).toHaveFocus());

    const x = closeButton();
    await user.click(x);
    await user.click(within(ask()!).getByRole('button', { name: BACK }));
    await waitFor(() => expect(x).toHaveFocus());
  });
});

test('OB3-16 (T10): a confirm over a modal closes alone on Escape', async () => {
  function Nest() {
    const [confirm, setConfirm] = useState(false);
    return (
      <Modal open onOpenChange={() => undefined} title="Forma">
        <button type="button" onClick={() => setConfirm(true)}>
          Sil
        </button>
        <ConfirmDialog
          open={confirm}
          onOpenChange={setConfirm}
          title="Silinsin?"
          confirmLabel="Sil"
          onConfirm={() => undefined}
        >
          <p>Mətn</p>
        </ConfirmDialog>
      </Modal>
    );
  }
  const user = userEvent.setup();
  render(<Nest />);
  await user.click(screen.getByRole('button', { name: 'Sil' }));
  expect(screen.getByRole('dialog', { name: 'Silinsin?' })).toBeInTheDocument();
  await user.keyboard('{Escape}');
  expect(screen.queryByRole('dialog', { name: 'Silinsin?' })).toBeNull();
  expect(screen.getByRole('dialog', { name: 'Forma' })).toBeInTheDocument();
});

test('OB3-17 / 18 (T11): the legacy props still keep a clean dialog open', async () => {
  let { user } = show('modal', { dismissible: false });
  await user.keyboard('{Escape}');
  await clickOverlay('modal');
  expect(dialogs()).toHaveLength(1);
  expect(ask()).toBeNull();
  cleanup();

  ({ user } = show('drawer', { closeOnEscape: false }));
  await user.keyboard('{Escape}');
  expect(dialogs()).toHaveLength(1);
});

test('OB3-19 (T12): a dirty ConfirmDialog asks on Escape and «Ləğv et»; a busy one keeps', async () => {
  const onOpenChange = vi.fn();
  const confirm = (props: { dirty?: boolean; isPending?: boolean }) => (
    <ConfirmDialog
      open
      onOpenChange={onOpenChange}
      title="Forma"
      confirmLabel="Təsdiqlə"
      onConfirm={() => undefined}
      {...props}
    >
      <p>Mətn</p>
    </ConfirmDialog>
  );
  const user = userEvent.setup();
  const { rerender } = render(confirm({ dirty: true }));
  await user.keyboard('{Escape}');
  expect(ask()).toBeInTheDocument();
  await user.click(within(ask()!).getByRole('button', { name: BACK }));
  await user.click(within(form()).getByRole('button', { name: 'Ləğv et' }));
  expect(ask()).toBeInTheDocument();
  await user.click(within(ask()!).getByRole('button', { name: YES }));
  expect(onOpenChange).toHaveBeenCalledWith(false);

  onOpenChange.mockClear();
  rerender(confirm({ isPending: true }));
  expect(within(form()).getByRole('button', { name: 'Ləğv et' })).toBeDisabled();
  await user.keyboard('{Escape}');
  expect(onOpenChange).not.toHaveBeenCalled();
});

test('OB3-20 (T13): CatalogFormModal «Ləğv et» asks when dirty and closes when clean', async () => {
  const onClose = vi.fn();
  const catalog = (dirty: boolean) => (
    <CatalogFormModal
      title="Forma"
      isEdit={false}
      canSave
      onSubmit={() => undefined}
      onClose={onClose}
      dirty={dirty}
    >
      <input aria-label="Ad" />
    </CatalogFormModal>
  );
  const user = userEvent.setup();
  const { rerender } = render(catalog(true));
  await user.click(within(form()).getByRole('button', { name: 'Ləğv et' }));
  expect(ask()).toBeInTheDocument();
  expect(onClose).not.toHaveBeenCalled();
  await user.click(within(ask()!).getByRole('button', { name: YES }));
  expect(onClose).toHaveBeenCalledTimes(1);

  rerender(catalog(false));
  await user.click(within(form()).getByRole('button', { name: 'Ləğv et' }));
  expect(ask()).toBeNull();
  expect(onClose).toHaveBeenCalledTimes(2);
});

test('OB3-21 (T14): ImportModal asks after typing; empty it closes at once', async () => {
  const onClose = vi.fn();
  const wrap = (ui: ReactNode) => (
    <QueryClientProvider client={createQueryClient()}>{ui}</QueryClientProvider>
  );
  const modal = (
    <ImportModal
      title="Forma"
      fields={[{ key: 'name', label: 'Ad', synonyms: ['ad'] }]}
      template={{ fileName: 'x.csv', content: 'Ad' }}
      dryRunKey={['ob3']}
      dryRun={() => new Promise<ImportDryRun>(() => undefined)}
      errorText={() => ''}
      save={() => Promise.resolve()}
      info="Qeyd"
      onClose={onClose}
    />
  );
  const user = userEvent.setup();
  const { unmount } = render(wrap(modal));
  await user.keyboard('{Escape}');
  expect(ask()).toBeNull();
  expect(onClose).toHaveBeenCalledTimes(1);
  unmount();

  render(wrap(modal));
  fireEvent.change(within(form()).getByRole('textbox'), { target: { value: 'Ad\nAb' } });
  await user.click(within(form()).getByRole('button', { name: 'Bağla' }));
  expect(ask()).toBeInTheDocument();
  expect(onClose).toHaveBeenCalledTimes(1);
  await user.click(within(ask()!).getByRole('button', { name: YES }));
  expect(onClose).toHaveBeenCalledTimes(2);
});

test('OB3-23: the ask texts in en', () => {
  const en = i18n.getFixedT('en');
  expect(en('common.discard.title')).toBe('You have unsaved changes. Close anyway?');
  expect(en('common.discard.back')).toBe('Back to the form');
  expect(en('common.discard.confirm')).toBe('Yes, close');
});
