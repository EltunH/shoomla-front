import { fireEvent, screen, within } from '@testing-library/react';
import type { renderApp } from './renderApp';

const ASK = 'Yazdıqlarınız yadda saxlanmayıb. Bağlansın?';
/** The × and the footer closes of the dialogs (Q720 a). */
const CLOSE = /^(Bağla|İmtina|Ləğv et)$/;

/**
 * A request runs (owner Q717 a): right after EACH close attempt (Escape, an outside press, the × and the footer close)
 * the dialog is still there and no ask opened. Checked only at the end, an ask opened by Escape is shut again by the
 * outside press as «Formaya qayıt» and a missing busy guard passes (OB gate G-4).
 */
export async function keepsOnEveryClose(
  user: ReturnType<typeof renderApp>['user'],
  dialog: HTMLElement,
  save: HTMLElement,
) {
  const stays = () => {
    expect(dialog).toBeInTheDocument();
    expect(screen.queryByRole('dialog', { name: ASK })).toBeNull();
  };
  await user.keyboard('{Escape}');
  stays();
  fireEvent.pointerDown(dialog.parentElement!);
  fireEvent.click(dialog.parentElement!);
  stays();
  const closes = within(dialog)
    .getAllByRole('button', { name: CLOSE })
    .filter((button) => button !== save);
  expect(closes.length).toBeGreaterThan(0);
  for (const button of closes) {
    fireEvent.click(button);
    stays();
  }
}
