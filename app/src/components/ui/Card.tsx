import type { Href } from 'expo-router';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { useReducedMotion } from '@/components/browser/useReducedMotion';
import { pressMotion } from '@/lib/web';
import { colors, radius, space } from '@/theme';

import { Tap } from './Tap';

/** White, 16 px corners and a thin border. With `href` the whole card is one link. */
export function Card({ children, href }: { children: ReactNode; href?: Href }) {
  const reduced = useReducedMotion();
  if (!href) return <View style={styles.card}>{children}</View>;
  return (
    <Tap href={href} style={({ pressed }) => [styles.card, pressed && styles.pressed, pressed && !reduced && { transform: [{ scale: 0.97 }] }, pressMotion]}>
      {children}
    </Tap>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.white, borderRadius: radius.card, borderWidth: 1, borderColor: colors.border, padding: space.lg, gap: space.sm },
  pressed: { borderColor: colors.primary },
});
