import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { EmptyState, ErrorState } from '@/components/ui/Message';
import { Sheet } from '@/components/ui/Sheet';
import { Loading, Skeleton } from '@/components/ui/Skeleton';
import { Txt } from '@/components/ui/Txt';
import { errorText } from '@/lib/errors';
import { formatDhaka } from '@/lib/format';
import { colors, space } from '@/theme';

import { useReviews, type Review } from './api';
import { Stars } from './Stars';

type Props = { garage: { id: string; name: string }; /** Several garages on the page: say which one. */ named?: boolean; full?: boolean };

/** Opens what people wrote about a garage, without leaving the page (PRD 18.5). */
export function ReviewsButton({ garage, named, full }: Props) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button label="View reviews" aria={named ? `View reviews of ${garage.name}` : undefined} variant="secondary" icon="star" full={full} onPress={() => setOpen(true)} />
      <Sheet open={open} onClose={() => setOpen(false)} title="Reviews">
        <Txt variant="cardTitle">{garage.name}</Txt>
        <Reviews garage={garage.id} open={open} />
      </Sheet>
    </>
  );
}

function Reviews({ garage, open }: { garage: string; open: boolean }) {
  const { data, error, refetch, hasNextPage, fetchNextPage } = useReviews(garage, open);
  if (!data) {
    if (error) return <ErrorState title="Unable to load reviews" text={errorText(error)} onRetry={refetch} />;
    return (
      <Loading>
        <View style={styles.list}>
          <Skeleton width="60%" height={32} />
          <Skeleton height={88} />
          <Skeleton height={88} />
        </View>
      </Loading>
    );
  }
  const { avg_rating: average, review_count: count } = data.pages[0];
  if (!count) return <EmptyState icon="star" title="No reviews yet" text="Drivers can write one after they park here." />;
  return (
    <>
      <View style={styles.row}>
        <Txt variant="title">{average.toFixed(1)}</Txt>
        <Stars rating={average} />
        <Txt color="neutralText">{`${count} ${count === 1 ? 'review' : 'reviews'}`}</Txt>
      </View>
      <View role="list">
        {data.pages
          .flatMap((p) => p.reviews)
          .map((r) => (
            <One key={r.id} review={r} />
          ))}
      </View>
      {hasNextPage && <Button label="Show more" variant="secondary" full onPress={() => fetchNextPage()} />}
    </>
  );
}

function One({ review: r }: { review: Review }) {
  return (
    <View role="listitem" style={styles.one}>
      <View style={styles.row}>
        <Txt variant="cardTitle">{r.first_name}</Txt>
        <Txt variant="small" color="neutralText">
          {formatDhaka(r.created_at, 'date')}
        </Txt>
      </View>
      <Stars rating={r.rating} size={16} />
      {r.comment && <Txt>{r.comment}</Txt>}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: space.lg },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: space.md, rowGap: space.xs },
  one: { gap: space.xs, paddingVertical: space.md, borderTopWidth: 1, borderTopColor: colors.border },
});
