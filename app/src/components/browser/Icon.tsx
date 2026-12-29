import { colors } from '@/theme';

import { iconShapes, type IconName } from './iconShapes';

export type { IconName };

type Props = { name: IconName; size?: number; color?: keyof typeof colors };

/** Decoration only. The words next to it, or the label of its button, carry the meaning. */
export function Icon({ name, size = 24, color = 'text' }: Props) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={colors[color]}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ flexShrink: 0, display: 'block' }}
    >
      <path d={iconShapes[name]} />
    </svg>
  );
}
