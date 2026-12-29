import type { ReactNode } from 'react';
import { View, type DimensionValue } from 'react-native';

import { data } from '@/lib/web';
import { colors, radius } from '@/theme';

/** A grey shape with the size of what is coming, so nothing jumps. */
export function Skeleton({ width = '100%', height = 16, round = false }: { width?: DimensionValue; height?: number; round?: boolean }) {
  return (
    <View
      aria-hidden
      {...data({ shimmer: '' })}
      style={{ width, height, borderRadius: round ? radius.full : radius.sm, backgroundColor: colors.border }}
    />
  );
}

/** Wrap skeletons in this. The screen checks wait until it is gone. */
export function Loading({ children, label = 'Loading' }: { children: ReactNode; label?: string }) {
  return (
    <View role="status" aria-busy aria-label={label}>
      {children}
    </View>
  );
}
