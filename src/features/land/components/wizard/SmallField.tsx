import { useId, type ReactNode } from 'react';

/** Lease-panel input: 13px, 9px 10px padding, 8px radius, 36px high (P:5431-5435). */
export const PANEL_INPUT =
  'min-h-0 rounded-[8px] px-[10px] py-[9px] text-[13px] pointer-coarse:min-h-11';

/** Row-group, section and trellis input: 13.5px, 10px 11px padding, 8px radius, 38px high (P:5483, P:5536, P:5580). */
export const SMALL_INPUT =
  'min-h-0 rounded-[8px] px-[11px] py-[10px] text-control pointer-coarse:min-h-11';

type SmallFieldProps = {
  label: string;
  /** Grey suffix inside the label, e.g. «avto» (P:5490). */
  note?: string;
  error?: string | undefined;
  children: (id: string) => ReactNode;
};

/** Wizard field with the prototype's small label: 11.5px / 600, slate-500, 5px above the control (P:5431, P:5482). */
export function SmallField({ label, note, error, children }: SmallFieldProps) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-[5px] block text-badge font-semibold text-muted">
        {label}
        {note && <span className="font-medium text-subtle"> {note}</span>}
      </label>
      {children(id)}
      {error && (
        <p role="alert" className="mt-1 text-[11px] text-danger-strong">
          {error}
        </p>
      )}
    </div>
  );
}
