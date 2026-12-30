import { StyleSheet, View } from 'react-native';

import { Card } from '@/components/ui/Card';
import { ListRow, Rows } from '@/components/ui/ListRow';
import { ErrorState } from '@/components/ui/Message';
import { Page } from '@/components/ui/Page';
import { Loading, Skeleton } from '@/components/ui/Skeleton';
import { Txt } from '@/components/ui/Txt';
import { errorText } from '@/lib/errors';
import { useSession } from '@/lib/session';
import { localPhone } from '@/lib/validate';
import { space } from '@/theme';

import { useProfile } from './api';

/** The profile tab, for customers and for owners. */
export default function ProfileScreen() {
  const session = useSession();
  const { data, error, refetch } = useProfile();
  return (
    <Page title="Profile" narrow>
      {data ? (
        <Card>
          <Txt variant="heading" headingLevel={2} numberOfLines={2}>
            {data.full_name}
          </Txt>
          <Txt color="neutralText">{session.status === 'user' ? session.email : ''}</Txt>
          <Txt color="neutralText">{data.phone ? localPhone(data.phone) : 'No mobile number'}</Txt>
        </Card>
      ) : error ? (
        <ErrorState text={errorText(error)} onRetry={refetch} />
      ) : (
        <Loading>
          <Card>
            <Skeleton width="60%" height={28} />
            <Skeleton width="80%" height={24} />
            <Skeleton width="40%" height={24} />
          </Card>
        </Loading>
      )}
      <View style={styles.menu}>
        <Rows>
          <ListRow icon="pencil" label="Edit profile" href="/account/edit" />
          {session.status === 'user' && session.role === 'user' && <ListRow icon="car" label="My vehicles" href="/vehicles" />}
          {session.status === 'user' && session.role === 'owner' && <ListRow icon="search" label="See garages as drivers do" href="/garages" />}
          <ListRow icon="settings-2" label="Settings" href="/account/settings" />
        </Rows>
      </View>
    </Page>
  );
}

const styles = StyleSheet.create({ menu: { gap: space.lg } });
