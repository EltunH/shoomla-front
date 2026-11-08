import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Drawer } from './Drawer';
import { Toaster } from './Toaster';
import { keepOpenOnToast, toast } from './toast';

const show = (fire: () => void) => {
  act(fire);
};

test('each kind has its role and the prototype accent; the close button covers the card', async () => {
  render(<Toaster />);
  show(() => {
    toast.success('saved');
    toast.error('failed');
    toast.warning('careful');
  });
  expect(screen.getByRole('alert')).toHaveClass('border-s-danger');
  const [success, warning] = screen.getAllByRole('status');
  expect(success).toHaveClass('border-s-brand-600');
  expect(warning).toHaveClass('border-s-warning-accent');
  if (!success) throw new Error('No success toast');
  await userEvent.click(within(success).getByRole('button'));
  expect(screen.queryByText('saved')).toBeNull();
  await userEvent.click(within(screen.getByRole('alert')).getByRole('button'));
  expect(screen.queryByText('failed')).toBeNull();
});

test('four at most, newest last; the same message within 1.5 s is dropped', () => {
  render(<Toaster />);
  show(() => {
    ['a', 'b', 'c', 'd', 'e'].forEach((message) => toast.success(message));
    toast.success('e');
  });
  expect(screen.getAllByRole('status').map((item) => item.textContent)).toEqual([
    '✓b×',
    '✓c×',
    '✓d×',
    '✓e×',
  ]);
});

test('success leaves after 4 s, an error after 6 s', () => {
  vi.useFakeTimers();
  render(<Toaster />);
  show(() => {
    toast.success('saved');
    toast.error('failed');
  });
  act(() => {
    vi.advanceTimersByTime(4000);
  });
  expect(screen.queryByText('saved')).toBeNull();
  expect(screen.getByText('failed')).toBeVisible();
  act(() => {
    vi.advanceTimersByTime(2000);
  });
  expect(screen.queryByText('failed')).toBeNull();
  vi.useRealTimers();
});

test('closing a toast keeps the drawer under it open', async () => {
  const onOpenChange = vi.fn();
  render(
    <>
      <Drawer open onOpenChange={onOpenChange} title="Form">
        <input aria-label="field" />
      </Drawer>
      <Toaster />
    </>,
  );
  show(() => {
    toast.error('failed');
  });
  // jsdom has no stylesheet, so it cannot see the card's `pointer-events-auto` over the modal's `body` rule.
  const user = userEvent.setup({ pointerEventsCheck: 0 });
  await user.click(within(screen.getByRole('alert')).getByRole('button'));
  expect(screen.queryByText('failed')).toBeNull();
  expect(onOpenChange).not.toHaveBeenCalled();
});

test('a toast closed by its own click is still not a click outside the drawer (check-order gate G-1)', () => {
  // Radix defers a modal's pointer-down-outside to the `click`; by then React has removed the toast card, so the
  // target is detached from `[data-toaster]` (seen live: the plan drawer closed with the lock toast).
  const toaster = document.createElement('div');
  toaster.setAttribute('data-toaster', '');
  const card = document.createElement('div');
  card.setAttribute('data-toast', '');
  const button = document.createElement('button');
  card.append(button);
  toaster.append(card);
  card.remove();
  const preventDefault = vi.fn();
  keepOpenOnToast({ target: button, preventDefault });
  expect(preventDefault).toHaveBeenCalled();
});
