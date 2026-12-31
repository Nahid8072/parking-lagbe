import { router } from 'expo-router';
import { View } from 'react-native';

import { overlaysClosed } from '@/components/browser/overlays';
import { Photo } from '@/components/browser/Photo';
import { ActionRow } from '@/components/ui/ActionBar';
import { Button } from '@/components/ui/Button';
import { Sheet } from '@/components/ui/Sheet';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Txt } from '@/components/ui/Txt';
import { canPay, payLabel } from '@/features/booking/payChoice';
import { photoUrl } from '@/features/garage/photo';
import { ReviewsButton } from '@/features/review/ReviewsButton';
import { formatBDT, formatHours } from '@/lib/format';
import { useSession } from '@/lib/session';
import { space } from '@/theme';

import type { Found } from './api';
import { distanceLabel, Fact, garageHref, ratingLabel, spacesLabel } from './GarageCard';
import { hoursLabel, type Period } from './period';

type Props = { garage: Found | null; open: boolean; onClose: () => void; period: Period; from?: string };

/** What a tap on a pin opens (PRD 13.3). */
export function GarageSheet({ garage: g, open, onClose, period, from }: Props) {
  const why = useCannotBook(g ? { full: !g.spaces_left, unpayable: !canPay(g) } : {});
  if (!g) return null;

  async function go(page: '' | '/book') {
    onClose();
    await overlaysClosed();
    router.push(garageHref(g!.id, period, page));
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={g.name}
      footer={<ActionRow total={formatBDT(g.total_price)} note={why ?? `for ${hoursLabel(period)}`} label="Book now" disabled={!!why} onPress={() => go('/book')} />}
    >
      <Photo src={g.image_path ? photoUrl(g.image_path, 'small') : undefined} alt={`Photo of ${g.name}`} />
      <View style={{ gap: space.sm }}>
        <StatusBadge status={g.spaces_left ? 'available' : 'full'} label={spacesLabel(g.spaces_left)} />
        <Txt variant="cardTitle">{formatBDT(g.price_per_hour)} per hour</Txt>
        <Txt color="neutralText">{[g.address, g.area, g.district].join(', ')}</Txt>
        <Fact icon="map-pin">{distanceLabel(g.distance_m, from)}</Fact>
        <Fact icon="star">{ratingLabel(g)}</Fact>
        <Fact icon="clock">{formatHours(g.open_time, g.close_time)}</Fact>
        <Fact icon="wallet">{payLabel(g)}</Fact>
        {g.amenities.length > 0 && <Fact icon="circle-check">{g.amenities.join(', ')}</Fact>}
      </View>
      <ReviewsButton garage={g} full />
      <Button label="View details" variant="secondary" full onPress={() => go('')} />
    </Sheet>
  );
}

/** Why the button is off, or nothing. The service decides again when somebody books. */
export function useCannotBook({ full, closed, unpayable }: { full?: boolean; closed?: boolean; unpayable?: boolean }): string | undefined {
  const session = useSession();
  if (unpayable) return 'Cannot be booked now';
  if (closed) return 'Closed at this time';
  if (full) return 'Full at this time';
  if (session.status === 'user' && session.role !== 'user') return 'Only drivers can book';
}
