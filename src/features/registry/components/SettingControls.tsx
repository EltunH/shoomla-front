import { Check, Loader2 } from 'lucide-react';
import { useId, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { errorMessageKey } from '@/shared/api';
import { cn } from '@/shared/lib/cn';
import { useInFlight } from '@/shared/lib/useInFlight';
import { Input, toast } from '@/shared/ui';

/** A parse result of a typed setting: the value to send (null = the default) or the error. */
export type Parsed<V> = { value: V | null } | { error: string };

/**
 * One settings row (P:2786-2791): label 13px / 600, description 11.5px #94a3b8 line 1.5 max 460, the control column
 * min 240 max 420; padding 14px 20px, bottom border #f8fafc; on a phone the control wraps under the text.
 */
export function SettingRow({
  label,
  description,
  children,
}: {
  label: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start gap-5 border-b border-[#f8fafc] px-5 py-[14px] last:border-b-0">
      <div className="min-w-[220px] flex-1">
        <p className="text-[13px] font-semibold text-ink">{label}</p>
        <p className="mt-[3px] max-w-[460px] text-[11.5px] leading-[1.5] text-subtle">
          {description}
        </p>
      </div>
      <div className="min-w-[240px] max-w-[420px] flex-none">{children}</div>
    </div>
  );
}

/** A read-only or «Bütün bağlar» value (P:2791): 13px / 600 #334155. */
export const SettingText = ({ children }: { children: ReactNode }) => (
  <p className="text-[13px] font-semibold text-ink-2">{children}</p>
);

/** The hint line under a control (P:2817-2820): 10.5px / 600 #cbd5e1. */
export const SettingHint = ({ children }: { children: ReactNode }) => (
  <p className="mt-[5px] text-[10.5px] font-semibold text-[#cbd5e1]">{children}</p>
);

/** The ✓ of a dirty field (P:2795): 30×30 #16a34a radius 8; busy while the save runs (owner request-button rule). */
function SaveCheck({
  label,
  pending,
  onSave,
}: {
  label: string;
  pending: boolean;
  onSave: () => void;
}) {
  const { t } = useTranslation();
  return (
    <button
      type="button"
      aria-label={t('registry.settings.saveField', { label })}
      title={t('registry.settings.save')}
      disabled={pending}
      aria-busy={pending || undefined}
      // The input keeps its focus: the click saves once, not a blur save and then a click (B-10).
      onMouseDown={(event) => event.preventDefault()}
      onClick={onSave}
      className="flex size-[30px] shrink-0 cursor-pointer items-center justify-center rounded-lg bg-brand-600 text-white disabled:cursor-not-allowed"
    >
      {pending ? (
        <Loader2 aria-hidden className="size-[15px] animate-spin" />
      ) : (
        <Check aria-hidden className="size-[15px]" />
      )}
    </button>
  );
}

/**
 * A typed setting (P:2792-2797): saves on blur, Enter or ✓, only when the text changed (owner Q338 a); an invalid
 * value is an inline error and nothing is sent; empty is what `parse` says (the default where the backend takes null,
 * Q337 a; else a field error, Q516 a). The backend validates again.
 */
export function TypedSetting<V>({
  label,
  text,
  placeholder,
  isNumeric = true,
  width = 'max-w-[240px]',
  maxLength,
  parse,
  isUnchanged,
  onSave,
  before,
}: {
  label: string;
  /** The stored value as shown. */
  text: string;
  placeholder?: string | undefined;
  isNumeric?: boolean;
  width?: string;
  maxLength?: number | undefined;
  parse: (typed: string) => Parsed<V>;
  /** The parsed value is what is stored already («180» over «180»): nothing is sent (Q338 a). */
  isUnchanged: (value: V | null) => boolean;
  /** Sends the value; resolves when the backend answered. */
  onSave: (value: V | null) => Promise<unknown>;
  before?: ReactNode;
}) {
  const { t } = useTranslation();
  const errorId = useId();
  const [draft, setDraft] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const inFlight = useInFlight();
  const isDirty = draft !== null && draft !== text;

  const save = () => {
    if (!isDirty) {
      setDraft(null);
      return;
    }
    const parsed = parse(draft);
    if ('error' in parsed) {
      setError(parsed.error);
      return;
    }
    if (isUnchanged(parsed.value)) {
      setDraft(null);
      return;
    }
    inFlight.run(() =>
      onSave(parsed.value).then(
        () => {
          setDraft(null);
          setError(null);
          toast.success(t('registry.settings.saved'));
        },
        (failure: unknown) => setError(t(errorMessageKey(failure))),
      ),
    );
  };

  return (
    <div>
      <div className="flex items-center gap-2">
        {before}
        <Input
          aria-label={label}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          value={draft ?? text}
          placeholder={placeholder}
          maxLength={maxLength}
          onChange={(event) => {
            setDraft(event.target.value);
            setError(null);
          }}
          onBlur={save}
          onKeyDown={(event) => {
            if (event.key === 'Enter') save();
          }}
          className={cn(
            'min-h-0 w-full rounded-lg px-[10px] py-2 text-[12.5px]',
            width,
            isNumeric && 'tnum',
          )}
        />
        {isDirty && <SaveCheck label={label} pending={inFlight.pending} onSave={save} />}
      </div>
      {error && (
        <p id={errorId} role="alert" className="mt-[5px] text-[11.5px] text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

/**
 * Option segment (P:2804-2808): border #e2e8f0 radius 9, buttons 7px 12px 11.5px / 700, the current one #16a34a white.
 * The current option again sends nothing (P:9993); `children` sits after the buttons (the level-name input).
 */
export function OptionSegment<V extends string | number>({
  label,
  options,
  value,
  disabled = false,
  pending = false,
  onPick,
}: {
  label: string;
  options: readonly { value: V; label: string }[];
  value: V | null;
  disabled?: boolean;
  pending?: boolean;
  onPick: (value: V) => void;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      aria-busy={pending || undefined}
      className="inline-flex flex-wrap overflow-hidden rounded-[9px] border border-border"
    >
      {options.map((option) => {
        const isOn = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={isOn}
            disabled={disabled || pending}
            onClick={() => !isOn && onPick(option.value)}
            className={cn(
              'cursor-pointer px-3 py-[7px] text-[11.5px] leading-[14px] font-bold disabled:cursor-not-allowed',
              isOn ? 'bg-brand-600 text-white' : 'bg-surface text-muted',
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

/** An option row that saves on a pick: toast «{label}: {option}» (P:9994-9995). */
export function OptionSetting<V extends string | number>({
  label,
  toastLabel = label,
  options,
  value,
  onSave,
}: {
  label: string;
  toastLabel?: string;
  options: readonly { value: V; label: string }[];
  value: V;
  onSave: (value: V) => Promise<unknown>;
}) {
  const { t } = useTranslation();
  const inFlight = useInFlight();
  return (
    <OptionSegment
      label={label}
      options={options}
      value={value}
      pending={inFlight.pending}
      onPick={(next) =>
        inFlight.run(() =>
          onSave(next).then(
            () =>
              toast.success(
                t('registry.settings.picked', {
                  label: toastLabel,
                  option: options.find((option) => option.value === next)?.label,
                }),
              ),
            (failure: unknown) => toast.error(t(errorMessageKey(failure))),
          ),
        )
      }
    />
  );
}

/** The backend's cap on a level name (openapi `terminologyL2` / `terminologyL3` maxLength). */
const TERM_MAX = 60;

/**
 * Level name (P:9987-9992, P:2804-2814): the base and the alternative as chips (a pick saves at once, the current one
 * again sends nothing, Q338 a) and a free input 150 wide (blur / Enter / ✓, trimmed, blank = the base name).
 */
export function TermSetting({
  label,
  base,
  alt,
  stored,
  onSave,
}: {
  label: string;
  base: string;
  alt: string;
  stored: string | null;
  onSave: (name: string | null) => Promise<unknown>;
}) {
  const { t } = useTranslation();
  const inFlight = useInFlight();
  const name = stored?.trim() || base;
  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <OptionSegment
          label={label}
          options={[base, alt].map((value) => ({ value, label: value }))}
          value={name}
          pending={inFlight.pending}
          onPick={(chip) =>
            inFlight.run(() =>
              onSave(chip).then(
                () => toast.success(t('registry.settings.saved')),
                (failure: unknown) => toast.error(t(errorMessageKey(failure))),
              ),
            )
          }
        />
        <TypedSetting<string>
          label={label}
          text={name}
          placeholder={t('registry.settings.customName')}
          isNumeric={false}
          width="max-w-[150px]"
          maxLength={TERM_MAX}
          parse={(typed) => ({ value: typed.trim() || null })}
          isUnchanged={(value) => (value ?? base) === name}
          onSave={onSave}
        />
      </div>
      <SettingHint>{t('registry.settings.defaultHint', { name: base })}</SettingHint>
    </div>
  );
}
