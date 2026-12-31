import type { InfiniteData, UseInfiniteQueryResult } from '@tanstack/react-query';
import { Fragment, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Photo } from '@/components/browser/Photo';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ErrorState } from '@/components/ui/Message';
import { Loading, Skeleton } from '@/components/ui/Skeleton';
import { errorText } from '@/lib/errors';
import { data as attributes } from '@/lib/web';
import { space } from '@/theme';

type Props<T> = {
  query: UseInfiniteQueryResult<InfiniteData<{ bookings: T[] }>>;
  card: (booking: T) => ReactNode;
  empty: ReactNode;
  photos?: boolean;
};

/** Twenty bookings at a time, and more when asked for. */
export function BookingList<T extends { id: string }>({ query, card, empty, photos = false }: Props<T>) {
  const { data, error, refetch, hasNextPage, fetchNextPage } = query;
  if (!data) {
    if (error) return <ErrorState text={errorText(error)} onRetry={refetch} />;
    return (
      <Loading>
        <View {...attributes({ grid: '' })}>
          {[1, 2].map((n) => (
            <Card key={n}>
              <View style={styles.top}>
                {photos && <Photo alt="" square={88} />}
                <View style={styles.words}>
                  <Skeleton width="80%" height={20} />
                  <Skeleton width="60%" />
                  <Skeleton width="50%" />
                </View>
              </View>
              <Skeleton width="70%" height={24} />
              <Skeleton width="50%" height={48} />
            </Card>
          ))}
        </View>
      </Loading>
    );
  }
  const bookings = data.pages.flatMap((p) => p.bookings);
  if (!bookings.length) return empty;
  return (
    <>
      <View {...attributes({ grid: '' })}>
        {bookings.map((b) => (
          <Fragment key={b.id}>{card(b)}</Fragment>
        ))}
      </View>
      {hasNextPage && <Button label="Show more" variant="secondary" full onPress={() => fetchNextPage()} />}
    </>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'flex-start', gap: space.md },
  words: { flex: 1, minWidth: 0, gap: space.sm },
});
