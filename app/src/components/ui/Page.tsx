import { router, useScrollToTop, type Href } from 'expo-router';
import { useEffect, useRef, type ComponentRef, type ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PageTitle } from '@/components/browser/PageTitle';
import { useReducedMotion } from '@/components/browser/useReducedMotion';
import { data } from '@/lib/web';
import { space } from '@/theme';

import { IconButton } from './IconButton';
import { Txt } from './Txt';

type Props = {
  /** The page heading, and the name of the browser tab. */
  title: string;
  /** Replaces the plain heading. It must contain a heading of level 1. */
  header?: ReactNode;
  children?: ReactNode;
  /** Shows a back button. The address is for people who came here directly and have nothing to go back to. */
  back?: Href;
  /** For forms and menus: at most 480 px wide, or this many, in the middle. */
  narrow?: boolean | number;
  /** An ActionBar. It stays in view under the scrolling content. */
  bar?: ReactNode;
};

export const goBack = (otherwise: Href) => (router.canGoBack() ? router.back() : router.replace(otherwise));

/** One screen: its title, a scrolling area and the usual padding. */
export function Page({ title, header, children, back, narrow = false, bar }: Props) {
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
          <View style={[styles.column, narrow !== false && { maxWidth: narrow === true ? 480 : narrow }]}>
          {back && (
            <View style={styles.back}>
              <IconButton icon="arrow-left" label="Back" onPress={() => goBack(back)} />
            </View>
          )}
          {header ?? (
            <Txt variant="title" headingLevel={1}>
              {title}
            </Txt>
          )}
          {children}
          </View>
        </View>
      </ScrollView>
      {bar}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, minHeight: 0 },
  scroll: { flex: 1 },
  content: { alignItems: 'center' },
  column: { width: '100%', gap: space.lg },
  // The arrow lines up with the text below it, not the edge of its touch area.
  back: { marginLeft: -10, marginBottom: -space.sm, alignSelf: 'flex-start' },
});
