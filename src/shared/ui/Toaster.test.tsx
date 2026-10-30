import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Drawer } from './Drawer';
import { Toaster } from './Toaster';
import { toast } from './toast';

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
  expect(screen.getByRole('alert')).toHaveClass('border-l-danger');
  const [success, warning] = screen.getAllByRole('status');
  expect(success).toHaveClass('border-l-brand-600');
  expect(warning).toHaveClass('border-l-warning-accent');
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
