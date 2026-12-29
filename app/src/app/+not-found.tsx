import { EmptyState } from '@/components/ui/Message';
import { Page } from '@/components/ui/Page';

export default function NotFoundScreen() {
  return (
    <Page title="Page not found">
      <EmptyState icon="search" title="We could not find this page" text="The address may be wrong, or the page has moved." action={{ label: 'Go to home', href: '/' }} />
    </Page>
  );
}
