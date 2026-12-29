import { Pressable, StyleSheet } from 'react-native';

import { Icon, type IconName } from '@/components/browser/Icon';
import { useReducedMotion } from '@/components/browser/useReducedMotion';
import { pressMotion } from '@/lib/web';
import { colors, radius, touchSize } from '@/theme';

type Props = {
  icon: IconName;
  /** Read aloud, because the button shows no words. */
  label: string;
  onPress: () => void;
  color?: keyof typeof colors;
  disabled?: boolean;
};

export function IconButton({ icon, label, onPress, color = 'neutralText', disabled = false }: Props) {
  const reduced = useReducedMotion();
  return (
    <Pressable
      role="button"
      aria-label={label}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        pressed && styles.down,
        pressed && !reduced && { transform: [{ scale: 0.97 }] },
        disabled && { opacity: 0.4 },
        pressMotion,
      ]}
    >
      <Icon name={icon} color={color} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { width: touchSize, height: touchSize, flexShrink: 0, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  down: { backgroundColor: colors.neutralFill },
});
