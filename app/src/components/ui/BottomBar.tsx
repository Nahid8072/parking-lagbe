import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, layers } from '@/theme';

/**
 * The one bar at the bottom of a screen: the tabs, or a price with a button.
 * It sits under the scrolling area and not on top of it, so it can never cover content.
 */
export function BottomBar({ children }: { children: ReactNode }) {
  const { bottom, left, right } = useSafeAreaInsets();
  return <View style={[styles.bar, { paddingBottom: bottom, paddingLeft: left, paddingRight: right }]}>{children}</View>;
}

const styles = StyleSheet.create({
  bar: { flexShrink: 0, backgroundColor: colors.white, borderTopWidth: 1, borderTopColor: colors.border, zIndex: layers.bottomBar },
});
