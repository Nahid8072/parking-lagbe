import { StyleSheet, View } from 'react-native';

import { Icon } from '@/components/browser/Icon';
import type { ToastTone } from '@/lib/toast';
import { colors, radius, space } from '@/theme';

import { IconButton } from './IconButton';
import { Txt } from './Txt';

const looks = {
  success: { icon: 'circle-check', color: 'successText', border: 'success' },
  danger: { icon: 'triangle-alert', color: 'dangerText', border: 'danger' },
  info: { icon: 'info', color: 'infoText', border: 'info' },
} as const;

export function ToastCard({ tone, text, onClose }: { tone: ToastTone; text: string; onClose: () => void }) {
  const look = looks[tone];
  return (
    <View style={[styles.card, { borderColor: colors[look.border] }]}>
      <Icon name={look.icon} color={look.color} />
      <Txt variant="small" style={styles.text}>
        {text}
      </Txt>
      <IconButton icon="x" label="Close message" onPress={onClose} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingLeft: space.md, paddingVertical: space.xs, backgroundColor: colors.white, borderWidth: 1, borderRadius: radius.md },
  text: { flex: 1, paddingVertical: space.xs },
});
