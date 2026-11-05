import { useController, type Control, type FieldPath, type FieldValues } from 'react-hook-form';
import { SearchSelect } from './SearchSelect';

type SearchSelectProps = Parameters<typeof SearchSelect>[0];

type FormSearchSelectProps<T extends FieldValues, N extends FieldPath<T>> = Omit<
  SearchSelectProps,
  'value' | 'onChange'
> & {
  control: Control<T>;
  name: N;
  /** Side effects of a new pick (reset dependent fields); SearchSelect skips a re-pick of the same option. */
  onPicked?: (value: string) => void;
  /** Run `onPicked` on a re-pick of the chosen option too (prototype `mkSel`, P:7772). */
  repick?: boolean;
};

/**
 * SearchSelect bound to a react-hook-form field: the field holds the value, validates like a registered input and
 * gets the input ref, so a failed submit focuses the picker.
 */
export function FormSearchSelect<T extends FieldValues, N extends FieldPath<T>>({
  control,
  name,
  onPicked,
  repick = false,
  ...props
}: FormSearchSelectProps<T, N>) {
  const {
    field: { value: raw, onChange, ref: inputRef },
  } = useController({ control, name });
  const value = typeof raw === 'string' ? raw : '';
  return (
    <SearchSelect
      {...props}
      ref={inputRef}
      value={value}
      {...(repick && onPicked ? { onRepick: () => onPicked(value) } : {})}
      onChange={(next) => {
        onChange(next);
        onPicked?.(next);
      }}
    />
  );
}
