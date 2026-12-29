import { Pressable, StyleSheet } from 'react-native';

import { Icon, type IconName } from '@/components/browser/Icon';
import { changeMotion } from '@/lib/web';
import { colors, radius, space, touchSize } from '@/theme';

import { Txt } from './Txt';

type Props = { label: string; selected?: boolean; onPress: () => void; icon?: IconName; disabled?: boolean };

/** A choice that is on or off, such as a filter or a quick time. */
export function Chip({ label, selected = false, onPress, icon, disabled = false }: Props) {
  const color = disabled ? 'secondaryText' : selected ? 'deepPurple' : 'text';
  return (
    <Pressable
      role="button"
      {...({ 'aria-pressed': selected } as object)}
      disabled={disabled}
      onPress={onPress}
      style={[styles.chip, selected && styles.on, disabled && styles.off, changeMotion]}
    >
      {selected ? <Icon name="check" size={16} color="deepPurple" /> : icon && <Icon name={icon} size={16} color={color} />}
      <Txt variant="label" color={color} numberOfLines={1} style={styles.label}>
        {label}
      </Txt>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: touchSize,
    minWidth: touchSize,
    maxWidth: '100%',
    paddingHorizontal: space.lg,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    backgroundColor: colors.white,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  on: { backgroundColor: colors.lightLavender, borderColor: colors.primary },
  off: { backgroundColor: colors.neutralFill, borderColor: colors.border },
  label: { flexShrink: 1 },
});
