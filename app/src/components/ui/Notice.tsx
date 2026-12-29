import { StyleSheet, View } from 'react-native';

import { Icon } from '@/components/browser/Icon';
import { colors, radius, space } from '@/theme';

import { Txt } from './Txt';

const looks = {
  danger: { icon: 'triangle-alert', color: 'dangerText', fill: 'dangerFill' },
  info: { icon: 'info', color: 'infoText', fill: 'infoFill' },
} as const;

/** A message about the whole form. An error about one field goes under that field. */
export function Notice({ tone = 'danger', children }: { tone?: keyof typeof looks; children: string }) {
  const look = looks[tone];
  return (
    <View role={tone === 'danger' ? 'alert' : 'status'} style={[styles.box, { backgroundColor: colors[look.fill] }]}>
      <Icon name={look.icon} size={20} color={look.color} />
      <Txt color={look.color} style={styles.text}>
        {children}
      </Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { flexDirection: 'row', gap: space.sm, padding: space.md, borderRadius: radius.md },
  text: { flex: 1 },
});
