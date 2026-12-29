import { useScrollToTop } from 'expo-router';
import { useEffect, useRef, type ComponentRef, type ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PageTitle } from '@/components/browser/PageTitle';
import { useReducedMotion } from '@/components/browser/useReducedMotion';
import { data } from '@/lib/web';
import { space } from '@/theme';

import { Txt } from './Txt';

type Props = {
  /** The page heading, and the name of the browser tab. */
  title: string;
  /** Replaces the plain heading. It must contain a heading of level 1. */
  header?: ReactNode;
  children?: ReactNode;
  /** An ActionBar. It stays in view under the scrolling content. */
  bar?: ReactNode;
};

/** One screen: its title, a scrolling area and the usual padding. */
export function Page({ title, header, children, bar }: Props) {
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const toTop = useRef({ scrollToTop: () => {} });
  const reduced = useReducedMotion();
  const { top } = useSafeAreaInsets();
  // Runs when the active tab is tapped.
  useScrollToTop(toTop);
  useEffect(() => {
    toTop.current = { scrollToTop: () => scroll.current?.scrollTo({ y: 0, animated: !reduced }) };
  }, [reduced]);
  return (
    <View style={styles.page}>
      <PageTitle>{title}</PageTitle>
      <ScrollView ref={scroll} style={styles.scroll} contentContainerStyle={{ paddingTop: top }}>
        <View role="main" {...data({ page: '', enter: '' })} style={styles.content}>
          {header ?? (
            <Txt variant="title" headingLevel={1}>
              {title}
            </Txt>
          )}
          {children}
        </View>
      </ScrollView>
      {bar}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, minHeight: 0 },
  scroll: { flex: 1 },
  content: { gap: space.lg },
});
