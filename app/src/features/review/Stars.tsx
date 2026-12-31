import { StyleSheet, View } from 'react-native';

import { Icon } from '@/components/browser/Icon';

/** One to five stars. An average is rounded to whole stars, so put the number next to it. */
export function Stars({ rating, size = 20 }: { rating: number; size?: number }) {
  const full = Math.round(rating);
  return (
    <View role="img" aria-label={`${rating} out of 5 stars`} style={styles.row}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Icon key={n} name="star" size={size} color={n <= full ? 'warning' : 'inputBorder'} filled={n <= full} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({ row: { flexDirection: 'row', gap: 2 } });
