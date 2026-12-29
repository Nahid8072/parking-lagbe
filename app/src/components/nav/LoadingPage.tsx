import { Page } from '@/components/ui/Page';
import { Loading, Skeleton } from '@/components/ui/Skeleton';
import { space } from '@/theme';
import { View } from 'react-native';

/** Shown for the moment it takes to find out who is signed in. */
export function LoadingPage({ title = 'Parking Lagbe', narrow }: { title?: string; narrow?: boolean }) {
  return (
    <Page title={title} narrow={narrow}>
      <Loading>
        <View style={{ gap: space.lg }}>
          <Skeleton height={48} />
          <Skeleton height={48} />
          <Skeleton height={48} />
        </View>
      </Loading>
    </Page>
  );
}
