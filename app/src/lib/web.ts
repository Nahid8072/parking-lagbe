import type { ViewStyle } from 'react-native';

import { curves, durations } from '@/theme';

/** Adds data-* attributes, which globalCss.ts uses. The phone apps ignore them. */
export const data = (attributes: Record<string, string>) => ({ dataSet: attributes }) as object;

/** Styles that browsers know and React Native's types do not. */
export const webStyle = (style: Record<string, string | number>) => style as ViewStyle;

export const pressMotion = webStyle({
  transitionProperty: 'transform, background-color, border-color, opacity',
  transitionDuration: `${durations.press}ms`,
  transitionTimingFunction: curves.out,
});

export const changeMotion = webStyle({
  transitionProperty: 'background-color, border-color, opacity, transform',
  transitionDuration: `${durations.change}ms`,
  transitionTimingFunction: curves.out,
});
