import { useId } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/browser/Icon';
import { changeMotion } from '@/lib/web';
import { colors, space, touchSize } from '@/theme';

import { FieldGroup, FieldNote } from './Field';
import { Txt } from './Txt';

type Props = { label: string; checked: boolean; onChange: (checked: boolean) => void; error?: string };

export function Checkbox({ label, checked, onChange, error }: Props) {
  const id = useId();
  const web = { 'aria-invalid': !!error, 'aria-describedby': error ? `${id}-note` : undefined } as object;
  return (
    <FieldGroup>
      <Pressable {...web} role="checkbox" aria-checked={checked} onPress={() => onChange(!checked)} style={styles.row}>
        <View style={[styles.box, checked && styles.on, !!error && styles.error, changeMotion]}>{checked && <Icon name="check" size={16} color="white" />}</View>
        <Txt style={styles.label}>{label}</Txt>
      </Pressable>
      <FieldNote id={`${id}-note`} error={error} />
    </FieldGroup>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: touchSize, flexDirection: 'row', alignItems: 'center', gap: space.md },
  box: { width: 24, height: 24, flexShrink: 0, borderRadius: 6, borderWidth: 2, borderColor: colors.inputBorder, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  on: { backgroundColor: colors.primary, borderColor: colors.primary },
  error: { borderColor: colors.danger },
  label: { flex: 1 },
});
