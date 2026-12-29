import { StyleSheet, View } from 'react-native';

import { Icon, type IconName } from '@/components/browser/Icon';
import { colors, radius, space } from '@/theme';

import { Txt } from './Txt';

type Color = keyof typeof colors;
type Look = { label: string; icon: IconName; color: Color; fill: Color };

// PRD 22.6. Always words, an icon and a colour together.
const looks = {
  available: { label: 'Available', icon: 'circle-check', color: 'successText', fill: 'successFill' },
  full: { label: 'Full', icon: 'ban', color: 'dangerText', fill: 'dangerFill' },
  open: { label: 'Open', icon: 'circle-check', color: 'successText', fill: 'successFill' },
  closed: { label: 'Closed', icon: 'ban', color: 'neutralText', fill: 'neutralFill' },
  suspended: { label: 'Suspended', icon: 'triangle-alert', color: 'dangerText', fill: 'dangerFill' },
  pending_payment: { label: 'Pending payment', icon: 'clock', color: 'warningText', fill: 'warningFill' },
  confirmed: { label: 'Confirmed', icon: 'circle-check', color: 'successText', fill: 'successFill' },
  in_progress: { label: 'In progress', icon: 'circle-play', color: 'infoText', fill: 'infoFill' },
  completed: { label: 'Completed', icon: 'check', color: 'neutralText', fill: 'neutralFill' },
  cancelled: { label: 'Cancelled', icon: 'circle-x', color: 'dangerText', fill: 'dangerFill' },
  expired: { label: 'Expired', icon: 'clock', color: 'neutralText', fill: 'neutralFill' },
} as const satisfies Record<string, Look>;

export type Status = keyof typeof looks;
export const statuses = Object.keys(looks) as Status[];

/** `label` replaces the usual words, for example "3 spaces left". */
export function StatusBadge({ status, label }: { status: Status; label?: string }) {
  const look = looks[status];
  return (
    <View style={[styles.badge, { backgroundColor: colors[look.fill] }]}>
      <Icon name={look.icon} size={16} color={look.color} />
      <Txt variant="caption" color={look.color} style={styles.label}>
        {label ?? look.label}
      </Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { alignSelf: 'flex-start', maxWidth: '100%', flexDirection: 'row', alignItems: 'center', gap: space.xs, paddingVertical: space.xs, paddingHorizontal: space.sm, borderRadius: radius.sm },
  label: { flexShrink: 1 },
});
