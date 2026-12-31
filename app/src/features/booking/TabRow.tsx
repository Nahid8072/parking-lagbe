import { ScrollView, StyleSheet, View } from 'react-native';

import { scrollRowToMe } from '@/components/browser/scroll';
import { Chip } from '@/components/ui/Chip';
import { data } from '@/lib/web';
import { space } from '@/theme';

type Props<T extends string> = { label: string; tabs: readonly { value: T; label: string }[]; value: T; onChange: (value: T) => void };

/** Parts of a list. They scroll sideways where they do not fit. */
export function TabRow<T extends string>({ label, tabs, value, onChange }: Props<T>) {
  return (
    <ScrollView {...data({ sideRow: '' })} horizontal showsHorizontalScrollIndicator={false} role="group" aria-label={label} contentContainerStyle={styles.row}>
      {tabs.map((t) => (
        <View key={t.value} ref={t.value === value ? scrollRowToMe : undefined}>
          <Chip label={t.label} selected={t.value === value} onPress={() => onChange(t.value)} />
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({ row: { gap: space.sm, paddingVertical: space.xs } });
