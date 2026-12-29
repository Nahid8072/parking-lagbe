import type { ComponentProps } from 'react';
import { useController, type Control, type FieldPath, type FieldValues } from 'react-hook-form';

import { Input } from './Input';

type Props<T extends FieldValues> = Omit<ComponentProps<typeof Input>, 'value' | 'onChangeText' | 'onBlur' | 'onSubmitEditing' | 'error' | 'ref'> & {
  control: Control<T>;
  name: FieldPath<T>;
  /** From lib/validate.ts. */
  check?: (value: string) => true | string;
  /** What the Enter key does. */
  onSend?: () => unknown;
};

/** An Input that belongs to a React Hook Form. */
export function FormInput<T extends FieldValues>({ control, name, check, onSend, ...rest }: Props<T>) {
  const {
    field: { ref, value, onChange, onBlur },
    fieldState,
  } = useController({ control, name, rules: { validate: check as never } });
  return <Input {...rest} ref={ref} value={value} onChangeText={onChange} onBlur={onBlur} onSubmitEditing={() => onSend?.()} error={fieldState.error?.message} />;
}
