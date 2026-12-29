import { EmptyState } from '@/components/ui/Message';
import { Page } from '@/components/ui/Page';

export default function SignInScreen() {
  return (
    <Page title="Sign in">
      <EmptyState icon="user" title="Sign-in is not ready yet" text="You will be able to sign in here soon." action={{ label: 'Go to home', href: '/' }} />
    </Page>
  );
}
