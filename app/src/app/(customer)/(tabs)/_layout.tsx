import { TabShell } from '@/components/nav/TabShell';
import { customerTabs } from '@/components/nav/tabs';

export default function CustomerTabs() {
  return <TabShell tabs={customerTabs} />;
}
