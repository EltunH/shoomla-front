import { act, fireEvent, render, renderHook, screen } from '@testing-library/react';
import { Button } from './Button';
import { ConfirmDialog } from './ConfirmDialog';
import { useInFlight } from '@/shared/lib/useInFlight';

// Owner rule 2026-11-09 (task_plan S4): a request button disables at the click, shows a spinner inside and re-enables
// after the answer; a second click while the request runs sends nothing.

test('Button loading: disabled, busy, a spinner, the same name and no width jump', () => {
  const { rerender } = render(<Button>Yadda saxla</Button>);
  const button = screen.getByRole('button', { name: 'Yadda saxla' });
  expect(button).toBeEnabled();
  expect(button.querySelector('[data-spinner]')).toBeNull();

  rerender(<Button loading>Yadda saxla</Button>);
  expect(button).toBeDisabled();
  expect(button).toHaveAttribute('aria-busy', 'true');
  // The label stays for screen readers and keeps the width; the spinner sits on top of it.
  expect(screen.getByRole('button', { name: 'Yadda saxla' })).toBe(button);
  expect(button.querySelector('[data-spinner]')).not.toBeNull();
  // Hidden by opacity, not `visibility: hidden`: a hidden label leaves the accessibility tree and the busy button would
  // have no name (live check 2026-11-09, Playwright found no «Əlavə et» while it saved).
  expect(button.querySelector('[data-label]')).toHaveClass('opacity-0');
  expect(button.querySelector('[data-label]')).not.toHaveClass('invisible');

  rerender(<Button>Yadda saxla</Button>);
  expect(button).toBeEnabled();
  expect(button).not.toHaveAttribute('aria-busy');
  expect(button.querySelector('[data-spinner]')).toBeNull();
});

test('useInFlight: two clicks before any render run the task once; it opens again after success and after an error', async () => {
  let release: (value?: unknown) => void = () => undefined;
  let calls = 0;
  const task = () => {
    calls += 1;
    return new Promise((resolve) => {
      release = resolve;
    });
  };
  const { result } = renderHook(() => useInFlight());
  act(() => {
    result.current.run(task);
    result.current.run(task);
  });
  expect(calls).toBe(1);
  expect(result.current.pending).toBe(true);
  await act(async () => {
    release();
    await Promise.resolve();
  });
  expect(result.current.pending).toBe(false);

  // After an error it opens again too.
  await act(async () => {
    result.current.run(() => Promise.reject(new Error('down')));
    await Promise.resolve();
    await Promise.resolve();
  });
  expect(result.current.pending).toBe(false);
  act(() => {
    result.current.run(task);
  });
  expect(calls).toBe(2);
});

test('ConfirmDialog: a double click on the confirm sends once; busy until the promise settles, Escape ignored', async () => {
  let calls = 0;
  let release: (value?: unknown) => void = () => undefined;
  const onOpenChange = vi.fn();
  render(
    <ConfirmDialog
      open
      onOpenChange={onOpenChange}
      title="Sil?"
      confirmLabel="Sil"
      onConfirm={() => {
        calls += 1;
        return new Promise((resolve) => {
          release = resolve;
        });
      }}
    >
      Mətn
    </ConfirmDialog>,
  );
  const confirm = screen.getByRole('button', { name: 'Sil' });
  fireEvent.click(confirm);
  fireEvent.click(confirm);
  expect(calls).toBe(1);
  expect(confirm).toHaveAttribute('aria-busy', 'true');
  fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' });
  expect(onOpenChange).not.toHaveBeenCalled();
  await act(async () => {
    release();
    await Promise.resolve();
  });
  expect(confirm).toBeEnabled();
});

test('a Button wired to useInFlight sends once on a double click and shows the spinner meanwhile', async () => {
  let calls = 0;
  let release: (value?: unknown) => void = () => undefined;
  function Save() {
    const { pending, run } = useInFlight();
    return (
      <Button
        loading={pending}
        onClick={() =>
          run(() => {
            calls += 1;
            return new Promise((resolve) => {
              release = resolve;
            });
          })
        }
      >
        Yadda saxla
      </Button>
    );
  }
  render(<Save />);
  const button = screen.getByRole('button', { name: 'Yadda saxla' });
  fireEvent.click(button);
  fireEvent.click(button);
  expect(calls).toBe(1);
  expect(button).toHaveAttribute('aria-busy', 'true');
  await act(async () => {
    release();
    await Promise.resolve();
  });
  expect(button).toBeEnabled();
});
