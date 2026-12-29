import type { Href } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Icon, type IconName } from '@/components/browser/Icon';
import { changeMotion } from '@/lib/web';
import { colors, radius, space } from '@/theme';

import { Tap } from './Tap';
import { Txt } from './Txt';

type Props = { icon: IconName; label: string; note?: string; href?: Href; onPress?: () => void; danger?: boolean };

/** One line of a menu. Put several in a Rows. */
export function ListRow({ icon, label, note, href, onPress, danger = false }: Props) {
  return (
    <Tap href={href} onPress={onPress} style={({ pressed }) => [styles.row, pressed && styles.pressed, changeMotion]}>
      <Icon name={icon} color={danger ? 'dangerText' : 'deepPurple'} />
      <View style={styles.words}>
        <Txt variant="cardTitle" color={danger ? 'dangerText' : 'text'}>
          {label}
        </Txt>
        {note && (
          <Txt variant="small" color="neutralText" numberOfLines={2}>
            {note}
          </Txt>
        )}
      </View>
      {href && <Icon name="chevron-right" size={20} color="secondaryText" />}
    </Tap>
  );
}

export function Rows({ children }: { children: React.ReactNode }) {
  return <View style={styles.rows}>{children}</View>;
}

const styles = StyleSheet.create({
  rows: { padding: space.xs, borderRadius: radius.card, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white },
  row: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.md, paddingVertical: space.sm, borderRadius: radius.md },
  pressed: { backgroundColor: colors.lightLavender },
  words: { flex: 1, minWidth: 0 },
});
