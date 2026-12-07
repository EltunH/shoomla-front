import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState, type ComponentProps } from 'react';
import { ConfirmDialog } from '@/shared/ui';
import lakesTabSrc from '@/features/irrigation/components/LakesTab.tsx?raw';
import catalogDeleteSrc from '@/features/registry/components/CatalogDeleteDialog.tsx?raw';
import copyRolesSrc from '@/features/registry/components/CopyRolesDialog.tsx?raw';
import deletePartySrc from '@/features/registry/components/DeletePartyDialog.tsx?raw';
import staffStatusSrc from '@/features/registry/components/StaffStatusCell.tsx?raw';
import lotSrc from '@/features/finance/components/StorageLotDialog.tsx?raw';
import shipSrc from '@/features/finance/components/ShipmentCard.tsx?raw';
import ziyanSrc from '@/features/finance/components/WriteOffDialogs.tsx?raw';
import cancelLogSrc from '@/features/irrigation/components/CancelLogDialog.tsx?raw';
import lakeSrc from '@/features/irrigation/components/LakeRemoveDialog.tsx?raw';
import planSrc from '@/features/irrigation/components/PlanDialogs.tsx?raw';
import salarySrc from '@/features/registry/components/SalaryStartRow.tsx?raw';

// Slice CF1a (docs/inventory/drafts/cf1-confirm-frame.md, variants B-F): the shared ConfirmDialog draws the prototype's
// own confirm frame per caller; callers that pass no `frame` keep today's frame (variant A / G, CF1b).

type Props = Partial<ComponentProps<typeof ConfirmDialog>>;
const open = (props: Props = {}) =>
  render(
    <ConfirmDialog
      open
      onOpenChange={() => undefined}
      title="Başlıq?"
      confirmLabel="Təsdiqlə"
      onConfirm={() => undefined}
      {...props}
    >
      <p>Mətn</p>
    </ConfirmDialog>,
  );
const parts = () => {
  const card = screen.getByRole('dialog');
  const [header, body, footer] = [...card.children] as [HTMLElement, HTMLElement, HTMLElement];
  return { card, overlay: card.parentElement as HTMLElement, header, body, footer };
};
/** The icon tile: the header's first child when it is a span (the title sits in a div). */
const tileOf = (header: HTMLElement) =>
  header.firstElementChild?.tagName === 'SPAN' ? (header.firstElementChild as HTMLElement) : null;

test('CF1-G1..G4 no frame (Q709 a): the registry delete frame at 400 (P:4109), 34 tile, «Ləğv et», lines, .5 overlay', () => {
  open();
  const { card, overlay, header, footer } = parts();
  expect(card).toHaveClass('max-w-[400px]');
  // Three card parts: no widening (P:57-59 «kiçik modallar kompakt qalır»).
  expect(card).not.toHaveClass('lg:w-[min(880px,92vw)]', 'shadow-modal');
  expect(overlay).toHaveClass('bg-overlay-modal');
  expect(tileOf(header)).toHaveClass('size-[34px]');
  expect(header).toHaveClass('border-b');
  expect(footer).toHaveClass('border-t');
  expect(screen.getByRole('button', { name: 'Ləğv et' })).toBeInTheDocument();
});

test('CF1-A1 / G1 (Q709 a): a content-rich card (`grows`) is 400 and 880 from lg', () => {
  open({ grows: true });
  expect(parts().card).toHaveClass('max-w-[400px]', 'lg:w-[min(880px,92vw)]');
});

test('CF1-A1 / G1 callers: registry delete and the field confirms grow; the lake restore drops its 420', () => {
  for (const src of [catalogDeleteSrc, deletePartySrc, copyRolesSrc, staffStatusSrc])
    expect(src).toMatch(/\n\s+grows\n/);
  expect(lakesTabSrc).not.toContain('width="compact"');
});

test('CF1-B1 / B2 / B9 (Q710 a, Q717 a): plain confirms close; a confirm with a reason field asks or keeps', () => {
  // Plain confirms close (OQ-18 / OQ-24): no `dismissible` left on the registry deletes and the plan delete.
  expect(catalogDeleteSrc).not.toContain('dismissible');
  expect(deletePartySrc).not.toContain('dismissible');
  // A typed reason asks before closing (owner Q717 a, slice OB5): plan end, log cancel, lake archive.
  for (const src of [planSrc, cancelLogSrc, lakeSrc]) {
    expect(src).not.toContain('dismissible');
    expect(src).toContain("dirty={trimmed !== ''}");
  }
  // Not moved yet (slice OB8): a typed reason keeps them open (Q691 a): Ziyan delete, lot / shipment reopen.
  expect(ziyanSrc).toContain('dismissible={false}');
  expect(lotSrc).toContain('dismissible={!isReopen}');
  expect(shipSrc).toContain('dismissible={!isReopen}');
});

test('CF1-B1 / B2: a plain confirm closes on Escape; a reason confirm does not', async () => {
  const user = userEvent.setup();
  const onOpenChange = vi.fn();
  open({ onOpenChange, dismissible: false });
  await user.keyboard('{Escape}');
  expect(onOpenChange).not.toHaveBeenCalled();
  cleanup();
  open({ onOpenChange });
  await user.keyboard('{Escape}');
  expect(onOpenChange).toHaveBeenCalledWith(false);
});

test('CF1-B6: Enter right after opening does not confirm (focus is on the cancel)', async () => {
  const user = userEvent.setup();
  const onConfirm = vi.fn();
  open({ onConfirm });
  await user.keyboard('{Enter}');
  expect(onConfirm).not.toHaveBeenCalled();
});

function WithOpener() {
  const [isOpen, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Aç
      </button>
      <ConfirmDialog
        open={isOpen}
        onOpenChange={setOpen}
        title="Başlıq?"
        confirmLabel="Təsdiqlə"
        onConfirm={() => undefined}
      >
        <p>Mətn</p>
      </ConfirmDialog>
    </>
  );
}

test('CF1-B7: focus returns to the opener after Escape and after the cancel', async () => {
  const user = userEvent.setup();
  render(<WithOpener />);
  const opener = screen.getByRole('button', { name: 'Aç' });
  await user.click(opener);
  await screen.findByRole('dialog');
  await user.keyboard('{Escape}');
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  await waitFor(() => expect(opener).toHaveFocus());
  await user.click(opener);
  await user.click(await screen.findByRole('button', { name: 'Ləğv et' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  await waitFor(() => expect(opener).toHaveFocus());
});

test('CF1-B1f..B8f lot close: 440, sides 22 below lg, shadow, .42, 38 slate tile, sub in the header, «İmtina», dark confirm', () => {
  open({ frame: 'lot', tone: 'dark', description: 'LT-001 · Alma' });
  const { card, overlay, header, body } = parts();
  expect(card).toHaveClass('max-w-[440px]', 'shadow-modal', 'px-[22px]', 'lg:px-[34px]');
  expect(card).not.toHaveClass('lg:w-[min(880px,92vw)]');
  expect(overlay).toHaveClass('bg-overlay-import');
  const tile = tileOf(header);
  expect(tile).toHaveClass('size-[38px]', 'bg-divider');
  expect(within(header).getByText('LT-001 · Alma')).toHaveClass(
    'text-badge',
    'text-subtle',
    'tnum',
  );
  expect(body).toHaveClass('pb-4');
  expect(screen.getByRole('button', { name: 'İmtina' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Təsdiqlə' })).toHaveClass('bg-ink');
});

test('CF1-B5f / B8f lot reopen: amber tile, green confirm', () => {
  open({ frame: 'lot', tone: 'primary', description: 'LT-001 · Alma' });
  expect(tileOf(parts().header)).toHaveClass('size-[38px]', 'bg-warning-tint');
  expect(screen.getByRole('button', { name: 'Təsdiqlə' })).toHaveClass('bg-brand-600');
});

test('CF1-B1f / C1f reopen (five card children in the prototype, live cf1a-proto-1280.txt): 880 from lg; lh normal', () => {
  open({ frame: 'lot', tone: 'primary', grows: true });
  const { card, body } = parts();
  expect(card).toHaveClass('max-w-[440px]', 'lg:w-[min(880px,92vw)]');
  // The label of the reason is lh normal in the prototype (P:4488); the texts carry their own line height.
  expect(body.firstElementChild).toHaveClass('leading-[normal]');
  expect(body.firstElementChild).not.toHaveClass('leading-[1.55]');
});

test('CF1-C1f..C7f shipment: 440, shadow, .42, no tile, 10 under the title, «İmtina» and a dark confirm 44 high', () => {
  open({ frame: 'shipment', tone: 'dark', isBlocked: true });
  const { card, overlay, header, body } = parts();
  expect(card).toHaveClass('max-w-[440px]', 'shadow-modal', 'px-[22px]');
  expect(overlay).toHaveClass('bg-overlay-import');
  expect(tileOf(header)).toBeNull();
  expect(body).toHaveClass('pt-[10px]', 'pb-0');
  expect(screen.getByRole('button', { name: 'İmtina' })).toHaveClass('min-h-11');
  const confirm = screen.getByRole('button', { name: 'Təsdiqlə' });
  expect(confirm).toHaveClass('bg-ink', 'min-h-11', 'disabled:bg-disabled');
  expect(confirm).toBeDisabled();
});

test('CF1-D1..D10 plain card: .5, padding 20, radius 14, gap 12, no lines, 15px title, no tile, buttons 44 gap 8', () => {
  open({ frame: 'card', cancelLabel: 'Geri', confirmClassName: 'px-4' });
  const { card, overlay, header, body, footer } = parts();
  expect(overlay).toHaveClass('bg-overlay-modal');
  expect(card).toHaveClass('max-w-[440px]', 'p-5', 'lg:p-5', 'rounded-card', 'gap-3');
  expect(card).not.toHaveClass('shadow-modal', 'px-6', 'lg:px-[34px]', 'rounded-modal');
  expect(header).toHaveClass('border-b-0', 'pb-0');
  expect(within(header).getByRole('heading')).toHaveClass('text-card-title');
  expect(tileOf(header)).toBeNull();
  expect(body).toHaveClass('py-0');
  expect(body.firstElementChild).toHaveClass('text-body', 'gap-3');
  expect(footer).toHaveClass('gap-2', 'border-t-0', 'pt-0');
  expect(screen.getByRole('button', { name: 'Geri' })).toHaveClass('min-h-11', 'py-0', 'px-4');
  const confirm = screen.getByRole('button', { name: 'Təsdiqlə' });
  expect(confirm).toHaveClass('min-h-11', 'py-0', 'px-4');
});

test('CF1-E1..E6 lake: 420, shadow, .42, no tile, gap 12, 13px text, buttons 44', () => {
  open({ frame: 'lake' });
  const { card, overlay, header, body } = parts();
  expect(card).toHaveClass('max-w-[420px]', 'shadow-modal');
  expect(card).not.toHaveClass('lg:w-[min(880px,92vw)]');
  expect(overlay).toHaveClass('bg-overlay-import');
  expect(tileOf(header)).toBeNull();
  expect(body).toHaveClass('pb-3');
  expect(body.firstElementChild).toHaveClass('text-body', 'gap-3');
  expect(screen.getByRole('button', { name: 'İmtina' })).toHaveClass('min-h-11', 'py-0');
  expect(screen.getByRole('button', { name: 'Təsdiqlə' })).toHaveClass(
    'min-h-11',
    'py-0',
    'bg-danger',
  );
});

test('CF1-F1..F4 Ziyan delete: 380, .44, no shadow, 34 trash tile, sides 22, 18 above the buttons, «İmtina»', () => {
  open({ frame: 'ziyan' });
  const { card, overlay, header, body } = parts();
  expect(card).toHaveClass('max-w-[380px]', 'px-[22px]');
  expect(card).not.toHaveClass('shadow-modal', 'lg:w-[min(880px,92vw)]');
  expect(overlay).toHaveClass('bg-overlay-agri');
  expect(tileOf(header)).toHaveClass('size-[34px]', 'bg-danger-tint');
  expect(body).toHaveClass('pb-[18px]');
  expect(body.firstElementChild).toHaveClass('gap-0');
  expect(screen.getByRole('button', { name: 'İmtina' })).toBeInTheDocument();
});

test('CF1-C4 .. C20 callers pass their prototype frame', () => {
  expect(lotSrc).toContain('frame="lot"');
  expect(lotSrc).toMatch(/tone=\{isReopen \? 'primary' : 'dark'\}/);
  expect(shipSrc).toContain('frame="shipment"');
  expect(shipSrc).toContain('tone="dark"');
  expect(lotSrc).toContain('grows={isReopen}');
  expect(shipSrc).toContain('grows={isReopen}');
  expect(ziyanSrc).toContain('frame="ziyan"');
  expect(cancelLogSrc).toContain('frame="card"');
  expect(lakeSrc).toContain('frame="lake"');
  expect(planSrc.match(/frame="card"/g)).toHaveLength(2);
  expect(planSrc).toContain('confirmClassName="px-4"');
  expect(salarySrc).toContain('frame="card"');
  // CF1-D8 / E5: the frame text is 13px at the normal line height (the plan line, P:2419); the salary and lake texts
  // carry their own 1.55 (P:4045, P:3646; found in the live run, the frame's `text-body` drops `leading-[1.55]`).
  expect(salarySrc).toContain('<p className="leading-[1.55] text-pretty">');
  expect(lakeSrc.match(/<p className="leading-\[1\.55\]">/g)).toHaveLength(2);
});
