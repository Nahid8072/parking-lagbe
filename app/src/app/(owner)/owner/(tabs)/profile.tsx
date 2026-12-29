import { EmptyState } from '@/components/ui/Message';
import { Page } from '@/components/ui/Page';

export default function OwnerProfileScreen() {
  return (
    <Page title="Profile">
      <EmptyState icon="user" title="You are not signed in" text="Sign in to see your profile." action={{ label: 'Sign in', href: '/sign-in' }} />
    </Page>
  );
}
