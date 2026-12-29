import { Text, type TextProps } from 'react-native';

import { colors, fontFamily, textStyles } from '@/theme';

type Props = TextProps & {
  variant?: keyof typeof textStyles;
  color?: keyof typeof colors;
  align?: 'left' | 'center' | 'right';
  /** 1 is the page title. Leave it out for text that is not a heading. */
  headingLevel?: 1 | 2 | 3;
};

export function Txt({ variant = 'body', color = 'text', align, headingLevel, style, ...rest }: Props) {
  return (
    <Text
      {...(headingLevel && { role: 'heading', 'aria-level': headingLevel })}
      style={[{ fontFamily, color: colors[color], textAlign: align, overflowWrap: 'anywhere' } as object, textStyles[variant], style]}
      {...rest}
    />
  );
}
