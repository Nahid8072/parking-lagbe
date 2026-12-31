import { colors } from '@/theme';

import { iconShapes } from './iconShapes';

/** Draws itself once. With reduced motion it is simply there. */
export function Tick({ size }: { size: number }) {
  return (
    <svg aria-hidden="true" data-tick="" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={colors.success} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" style={{ display: 'block' }}>
      <path d={iconShapes.check} pathLength={1} />
    </svg>
  );
}
