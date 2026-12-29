import { useId } from 'react';
import { StyleSheet, View } from 'react-native';

import { space } from '@/theme';

import { Chip } from './Chip';
import { FieldGroup, FieldNote } from './Field';
import { Txt } from './Txt';

type Props<T extends string> = { label: string; options: readonly { value: T; label: string }[]; value: T; onChange: (value: T) => void; hint?: string };

/** One of a few short choices, all visible at once. For longer lists use Select. */
export function Choices<T extends string>({ label, options, value, onChange, hint }: Props<T>) {
  const id = useId();
  return (
    <FieldGroup>
      <Txt id={`${id}-label`} variant="label">
        {label}
      </Txt>
      <View role="group" aria-labelledby={`${id}-label`} style={styles.row}>
        {options.map((o) => (
          <Chip key={o.value} label={o.label} selected={o.value === value} onPress={() => onChange(o.value)} />
        ))}
      </View>
      <FieldNote id={`${id}-note`} hint={hint} />
    </FieldGroup>
  );
}

const styles = StyleSheet.create({ row: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm } });
