import { useId, type ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Overlay } from '@/components/browser/Overlay';
import { data } from '@/lib/web';
import { colors, space } from '@/theme';

import { IconButton } from './IconButton';
import { Txt } from './Txt';

type Props = {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  /** Stays in view under the scrolling content. Put the main button here. */
  footer?: ReactNode;
  /** Stays in view above the scrolling content, such as a map, which must not scroll with it. */
  top?: ReactNode;
  /** Fills the screen of a phone, for the map. */
  full?: boolean;
};

/**
 * A bottom sheet on phones and a centred dialog from 768 px. Escape, the backdrop,
 * the close button, the browser's Back button and dragging the handle all close it.
 */
export function Sheet({ open, onClose, title, children, footer, top: above, full = false }: Props) {
  const titleId = useId();
  const { top, bottom } = useSafeAreaInsets();
  return (
    <Overlay open={open} onClose={onClose} kind={full ? 'full' : 'sheet'} labelledBy={titleId}>
      <View style={[styles.header, full && { paddingTop: space.xs + top }]}>
        <Txt id={titleId} variant="heading" headingLevel={2} style={styles.title}>
          {title}
        </Txt>
        <IconButton icon="x" label="Close" onPress={onClose} />
      </View>
      {above}
      <ScrollView {...data({ scrollArea: '' })} tabIndex={0} style={[styles.scroll, full && styles.fill]} contentContainerStyle={[styles.content, { paddingBottom: space.lg + (footer ? 0 : bottom) }]}>
        {children}
      </ScrollView>
      {footer && <View style={[styles.footer, { paddingBottom: space.md + bottom }]}>{footer}</View>}
    </Overlay>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: 56, paddingLeft: space.lg, paddingRight: space.sm, paddingVertical: space.xs },
  title: { flex: 1 },
  scroll: { flexGrow: 0, flexShrink: 1 },
  fill: { flexGrow: 1 },
  content: { paddingHorizontal: space.lg, paddingTop: space.xs, gap: space.lg },
  footer: { padding: space.md, paddingHorizontal: space.lg, gap: space.sm, borderTopWidth: 1, borderTopColor: colors.border },
});
