import type { Href } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Icon, type IconName } from '@/components/browser/Icon';
import { Photo } from '@/components/browser/Photo';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Txt } from '@/components/ui/Txt';
import { photoUrl } from '@/features/garage/photo';
import { formatDistance } from '@/lib/distance';
import { formatBDT } from '@/lib/format';
import { space } from '@/theme';

import type { Found, Reason } from './api';
import type { Period } from './period';

export const garageHref = (id: string, p: Period, page: '' | '/book' = '') => `/garages/${id}${page}?${new URLSearchParams(p)}` as Href;

export const spacesLabel = (n: number) => (n ? `${n} ${n === 1 ? 'space' : 'spaces'} left` : 'Full');
export const ratingLabel = (g: Pick<Found, 'avg_rating' | 'review_count'>) =>
  g.review_count ? `${g.avg_rating.toFixed(1)} (${g.review_count} ${g.review_count === 1 ? 'review' : 'reviews'})` : 'No reviews yet';
/** `from` is the name of the place that was searched. Without it the distance is from the person. */
export const distanceLabel = (metres: number, from?: string) => (from ? `${formatDistance(metres)} from ${from}` : `${formatDistance(metres)} away`);

const reasonText: Record<Reason, (g: Found) => string> = {
  best_match: () => 'Best match of distance, price and rating',
  nearest: (g) => `Nearest: ${formatDistance(g.distance_m)}`,
  cheapest: (g) => `Cheapest: ${formatBDT(g.price_per_hour)} per hour`,
  best_rated: (g) => `Best rated: ${g.avg_rating.toFixed(1)} stars`,
};

type Props = { garage: Found; period: Period; from?: string; reasons?: Reason[] };

/** One garage in the search, on the home page and among the recommendations. */
export function GarageCard({ garage: g, period, from, reasons }: Props) {
  return (
    <Card href={garageHref(g.id, period)}>
      {reasons && (
        <View>
          {reasons.map((r) => (
            <Txt key={r} variant="label" color="deepPurple">
              {reasonText[r](g)}
            </Txt>
          ))}
        </View>
      )}
      <View style={styles.top}>
        <Photo src={g.image_path ? photoUrl(g.image_path, 'small') : undefined} alt="" square={88} />
        <View style={styles.words}>
          <Txt variant="cardTitle" headingLevel={3} numberOfLines={2}>
            {g.name}
          </Txt>
          <Txt variant="small" color="neutralText" numberOfLines={1}>
            {`${g.area}, ${g.district}`}
          </Txt>
          <Fact icon="map-pin">{distanceLabel(g.distance_m, from)}</Fact>
          <Fact icon="star">{ratingLabel(g)}</Fact>
        </View>
      </View>
      <View style={styles.bottom}>
        <Txt variant="cardTitle">{formatBDT(g.price_per_hour)} per hour</Txt>
        <StatusBadge status={g.spaces_left ? 'available' : 'full'} label={spacesLabel(g.spaces_left)} />
      </View>
    </Card>
  );
}

export function Fact({ icon, children }: { icon: IconName; children: string }) {
  return (
    <View style={styles.fact}>
      <Icon name={icon} size={20} color="secondaryText" />
      <Txt variant="small" style={styles.words}>
        {children}
      </Txt>
    </View>
  );
}

export function GarageCardSkeleton() {
  return (
    <Card>
      <View style={styles.top}>
        <Photo alt="" square={88} />
        <View style={[styles.words, { gap: space.sm }]}>
          <Skeleton width="80%" height={20} />
          <Skeleton width="60%" />
          <Skeleton width="50%" />
        </View>
      </View>
      <Skeleton width="70%" height={24} />
    </Card>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'flex-start', gap: space.md },
  words: { flex: 1, minWidth: 0 },
  bottom: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: space.sm },
  fact: { flexDirection: 'row', gap: 6, alignItems: 'flex-start' },
});
