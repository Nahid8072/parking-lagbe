import { TabSlot, useTabsWithTriggers, useTabTrigger } from 'expo-router/ui';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/browser/Icon';
import { BottomBar } from '@/components/ui/BottomBar';
import { Txt } from '@/components/ui/Txt';
import { changeMotion, data } from '@/lib/web';
import { colors, radius, space, touchSize } from '@/theme';

import type { Tab } from './tabs';

type Props = {
  tabs: Tab[];
  /** Names of tabs that show a dot, because something in them is unread. */
  unread?: string[];
};

/** Tabs at the bottom, or a sidebar from 1024 px. CSS picks one, so the first paint is right. */
export function TabShell({ tabs, unread = [] }: Props) {
  // The router redraws NavigationContent only when its children are new objects. The React
  // Compiler would reuse them, and the screen would stay the same after a tap.
  'use no memo';
  const { NavigationContent } = useTabsWithTriggers({
    triggers: tabs.map(({ name, href }) => ({ type: 'internal', name, href })),
    backBehavior: 'history',
  });
  const { top, left } = useSafeAreaInsets();
  return (
    <View style={styles.shell}>
      <NavigationContent>
        <View {...data({ only: 'desktop' })} role="navigation" aria-label="Main" style={[styles.sidebar, { paddingTop: space.xl + top, paddingLeft: space.md + left }]}>
          <Txt variant="heading" color="primary" style={styles.brand}>
            Parking Lagbe
          </Txt>
          {tabs.map((t) => (
            <TabLink key={t.name} tab={t} unread={unread.includes(t.name)} wide />
          ))}
        </View>
        <View style={styles.main}>
          <TabSlot style={styles.slot} />
          <View {...data({ only: 'phone' })} role="navigation" aria-label="Main">
            <BottomBar>
              <View style={styles.row}>
                {tabs.map((t) => (
                  <TabLink key={t.name} tab={t} unread={unread.includes(t.name)} />
                ))}
              </View>
            </BottomBar>
          </View>
        </View>
      </NavigationContent>
    </View>
  );
}

function TabLink({ tab, unread, wide = false }: { tab: Tab; unread: boolean; wide?: boolean }) {
  const { trigger, triggerProps } = useTabTrigger({ name: tab.name });
  const { isFocused, onPress, onLongPress } = triggerProps;
  const web = { href: trigger?.resolvedHref, 'aria-current': isFocused ? 'page' : undefined } as object;
  const color = isFocused ? 'deepPurple' : 'neutralText';
  return (
    <Pressable
      {...web}
      role="link"
      aria-label={unread ? `${tab.label}, unread` : tab.label}
      onPress={onPress}
      onLongPress={onLongPress}
      style={wide ? [styles.wide, isFocused && styles.wideOn, changeMotion] : styles.tab}
    >
      <View style={wide ? undefined : [styles.pill, isFocused && styles.pillOn, changeMotion]}>
        <Icon name={tab.icon} color={color} />
        {unread && <View style={[styles.dot, wide && styles.dotWide]} />}
      </View>
      <Txt variant={wide ? 'label' : 'caption'} color={color} numberOfLines={1}>
        {tab.label}
      </Txt>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  shell: { flex: 1, flexDirection: 'row' },
  main: { flex: 1, minWidth: 0 },
  slot: { flexShrink: 1, minHeight: 0 },
  sidebar: { width: 240, gap: space.sm, paddingRight: space.md, backgroundColor: colors.white, borderRightWidth: 1, borderRightColor: colors.border },
  brand: { paddingHorizontal: space.md, paddingBottom: space.lg },
  wide: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.md, borderRadius: radius.md },
  wideOn: { backgroundColor: colors.lightLavender },
  row: { flexDirection: 'row' },
  // The width follows the label, so "Notifications" fits at 320 px.
  tab: { flexGrow: 1, flexShrink: 1, flexBasis: 'auto', minWidth: touchSize, minHeight: 56, alignItems: 'center', justifyContent: 'center', gap: 2 },
  pill: { paddingHorizontal: space.md, paddingVertical: 2, borderRadius: radius.full },
  pillOn: { backgroundColor: colors.lightLavender },
  dot: { position: 'absolute', top: 0, right: 10, width: 10, height: 10, borderRadius: radius.full, backgroundColor: colors.danger, borderWidth: 1, borderColor: colors.white },
  dotWide: { right: -2 },
});
