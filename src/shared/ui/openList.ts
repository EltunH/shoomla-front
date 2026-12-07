import type { KeyboardEvent as ReactKeyboardEvent } from 'react';

/**
 * An open list inside a Modal or Drawer takes the first Escape and closes itself; the dialog stays and asks nothing
 * (owner OQ-32 a). Radix hears Escape on the document before the field does, so the shell skips an Escape whose target
 * sits in an open list: a search list marks itself with `role="combobox"` + `aria-expanded`, any other list with
 * `openListProps` on the box around its button and rows.
 */
export function keepOpenOnListEscape(event: KeyboardEvent) {
  const target = event.target instanceof Element ? event.target : null;
  if (target?.closest('[role="combobox"][aria-expanded="true"], [data-open-list]'))
    event.preventDefault();
}

/** Props for the box around a custom list's button and rows: while `open`, Escape inside it only runs `close`. */
export function openListProps(open: boolean, close: () => void) {
  return {
    'data-open-list': open ? '' : undefined,
    onKeyDown: (event: ReactKeyboardEvent) => {
      if (event.key !== 'Escape' || !open) return;
      event.stopPropagation();
      close();
    },
  };
}
