import { monthAgoIso, todayIso } from './format';
import type { JournalFilters } from './types';

/**
 * What the page keeps across a tab or header farm change (P:8652, P:14554-14555, P:14614): the journal filters and
 * search (FW-01 G-3), and the attendance dialog's last orchard and day (null: the first orchard, today; FW-01b G-1).
 */
export type JournalView = {
  filters: JournalFilters;
  search: string;
  /** The dialog orchard and day, the sheet month (null: first orchard, today, this month; `davAy` P:14521-14522). */
  attendance: { farm: string | null; day: string | null; month: string | null };
  /** «Jurnal» / «Davamiyyət tabeli» (`fwTab` P:14546; journal range gate G-5). */
  tab: 'journal' | 'attendance';
};

/** The default view: the last month and nothing else (P:10999-11000). */
export function defaultJournalView(): JournalView {
  const today = todayIso();
  return {
    filters: {
      from: monthAgoIso(today),
      to: today,
      parcelId: '',
      status: '',
      group: '',
      keepPending: true,
    },
    search: '',
    attendance: { farm: null, day: null, month: null },
    tab: 'journal',
  };
}
