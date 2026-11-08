import { monthAgoIso, todayIso } from './format';
import type { JournalFilters } from './types';

/** The journal filters and search, kept by the page across a header farm change (P:8652, FW-01 G-3). */
export type JournalView = { filters: JournalFilters; search: string };

/** The default view: the last month and nothing else (P:10999-11000). */
export function defaultJournalView(): JournalView {
  const today = todayIso();
  return {
    filters: { from: monthAgoIso(today), to: today, parcelId: '', status: '', group: '' },
    search: '',
  };
}
