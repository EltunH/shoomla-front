// The journal's date window (map §3, P:10122-10125): the shown days are local; the backend takes instants with their
// zone (owner §32, `audit-list-query.dto.ts:11`), so a day is sent as its first and last moment in the browser's zone.

const pad = (value: number) => String(value).padStart(2, '0');

/** A local date as `YYYY-MM-DD`. */
const dayOf = (date: Date) =>
  `${String(date.getFullYear())}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

/** The default window (P:10123-10125): from = today with `setMonth(month − 1)` (the 31st rolls over), to = today. */
export function defaultWindow() {
  const today = new Date();
  const from = new Date(today);
  from.setMonth(from.getMonth() - 1);
  return { from: dayOf(from), to: dayOf(today) };
}

/** `+04:00`: the browser's offset at a local moment. */
function zoneOf(date: Date) {
  const minutes = -date.getTimezoneOffset();
  const whole = Math.abs(minutes);
  return `${minutes < 0 ? '-' : '+'}${pad(Math.floor(whole / 60))}:${pad(whole % 60)}`;
}

/** A local day and time (`HH:mm:ss[.sss]`) with the browser's zone at that moment. */
export const instantAt = (day: string, time: string) =>
  `${day}T${time}${zoneOf(new Date(`${day}T${time}`))}`;

/** The first (`00:00:00`) or last (`23:59:59.999`) moment of a local day, with its zone. */
export const instantOf = (day: string, edge: 'start' | 'end') =>
  instantAt(day, edge === 'start' ? '00:00:00' : '23:59:59.999');
