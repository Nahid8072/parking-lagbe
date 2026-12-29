import { onlineManager } from '@tanstack/react-query';
import { useSyncExternalStore } from 'react';
import { StyleSheet, View } from 'react-native';

import { Icon } from '@/components/browser/Icon';
import { colors, space } from '@/theme';

import { Txt } from './Txt';

const subscribe = (changed: () => void) => onlineManager.subscribe(changed);

/** At the top of every page while there is no connection. What was loaded stays. */
export function OfflineBar() {
  const online = useSyncExternalStore(subscribe, () => onlineManager.isOnline(), () => true);
  return <View role="status">{!online && <OfflineMessage />}</View>;
}

export function OfflineMessage() {
  return (
    <View style={styles.bar}>
      <Icon name="wifi-off" size={20} color="warningText" />
      <Txt variant="label" color="warningText" style={styles.text}>
        You are offline. Some things may be out of date.
      </Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.sm, paddingVertical: space.sm, paddingHorizontal: space.lg, backgroundColor: colors.warningFill, borderBottomWidth: 1, borderBottomColor: colors.warning },
  text: { flexShrink: 1 },
});
