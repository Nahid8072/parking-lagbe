import { StyleSheet, View } from 'react-native';

import { space } from '@/theme';

import { BottomBar } from './BottomBar';
import { Button } from './Button';
import { Txt } from './Txt';

type Props = { total: string; note?: string; label: string; onPress: () => unknown; disabled?: boolean };

/** The booking bar: the total on the left, one button on the right. */
export function ActionBar({ total, note, label, onPress, disabled }: Props) {
  return (
    <BottomBar>
      <View style={styles.row}>
        <View style={styles.price}>
          <Txt variant="heading">{total}</Txt>
          {note && (
            <Txt variant="small" color="secondaryText">
              {note}
            </Txt>
          )}
        </View>
        <Button label={label} onPress={onPress} disabled={disabled} />
      </View>
    </BottomBar>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.sm, paddingHorizontal: space.lg },
  price: { flex: 1, minWidth: 0 },
});
