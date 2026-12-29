import { TabShell } from '@/components/nav/TabShell';
import { ownerTabs } from '@/components/nav/tabs';

export default function OwnerTabs() {
  return <TabShell tabs={ownerTabs} />;
}
