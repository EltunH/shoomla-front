import { useCallback, useRef, useState } from 'react';

/**
 * One request at a time for a button or a form (owner rule 2026-11-09, task_plan S4). `run(task)` starts the task
 * unless one is still running; the check is a ref, so a second click that lands before React re-renders the disabled
 * button sends nothing (a time window or `disabled` alone let a second request through on a busy machine). `pending`
 * drives the button's spinner; it clears when the task settles, success or error.
 */
export function useInFlight() {
  const busy = useRef(false);
  const [pending, setPending] = useState(false);
  const run = useCallback((task: () => unknown) => {
    if (busy.current) return;
    busy.current = true;
    setPending(true);
    const done = () => {
      busy.current = false;
      setPending(false);
    };
    // The task starts now (the request leaves at the click); its own handlers report errors, this only reopens.
    let result: unknown;
    try {
      result = task();
    } catch {
      done();
      return;
    }
    void Promise.resolve(result)
      .catch(() => undefined)
      .finally(done);
  }, []);
  return { pending, run };
}
