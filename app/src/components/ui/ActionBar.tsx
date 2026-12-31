import type { Href } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { space } from '@/theme';

import { BottomBar } from './BottomBar';
import { Button } from './Button';
import { Txt } from './Txt';

type Props = { total: string; note?: string; label: string; href?: Href; onPress?: () => unknown; disabled?: boolean; loading?: boolean };

/** The booking bar: the total on the left, one button on the right. */
export function ActionBar(props: Props) {
  return (
    <BottomBar>
      <View style={styles.padding}>
        <ActionRow {...props} />
      </View>
    </BottomBar>
  );
}

/** The same without the bar, for the footer of a sheet. */
export function ActionRow({ total, note, label, href, onPress, disabled, loading }: Props) {
  return (
      <View style={styles.row}>
        <View style={styles.price}>
          <Txt variant="heading">{total}</Txt>
          {note && (
            <Txt variant="small" color="secondaryText">
              {note}
            </Txt>
          )}
        </View>
        <Button label={label} href={href} onPress={onPress} disabled={disabled} loading={loading} />
      </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  padding: { paddingVertical: space.sm, paddingHorizontal: space.lg },
  price: { flex: 1, minWidth: 0 },
});
