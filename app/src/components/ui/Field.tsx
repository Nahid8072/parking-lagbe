import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Icon } from '@/components/browser/Icon';
import { data } from '@/lib/web';
import { colors, radius } from '@/theme';

import { Txt } from './Txt';

/** The line under a field: what went wrong, or else a hint. */
export function FieldNote({ id, error, hint }: { id: string; error?: string; hint?: string }) {
  if (!error && !hint) return null;
  return (
    <View id={id} {...(error && data({ error: '' }))} role={error ? 'alert' : undefined} style={styles.note}>
      {error && <Icon name="triangle-alert" size={16} color="dangerText" />}
      <Txt variant="small" color={error ? 'dangerText' : 'secondaryText'} style={styles.noteText}>
        {error ?? hint}
      </Txt>
    </View>
  );
}

export function FieldGroup({ children }: { children: ReactNode }) {
  return <View style={styles.group}>{children}</View>;
}

export const fieldStyles = StyleSheet.create({
  box: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    borderRadius: radius.md,
    backgroundColor: colors.white,
    flexDirection: 'row',
    alignItems: 'center',
  },
  focused: { borderColor: colors.primary },
  error: { borderColor: colors.danger },
  disabled: { backgroundColor: colors.neutralFill, borderColor: colors.border },
});

const styles = StyleSheet.create({
  group: { gap: 6, alignSelf: 'stretch' },
  note: { flexDirection: 'row', gap: 6, alignItems: 'flex-start' },
  noteText: { flex: 1 },
});
