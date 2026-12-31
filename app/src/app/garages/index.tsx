import { SearchScreen } from '@/features/search/SearchScreen';

/** The search without the customer's tabs, for owners who look at garages. */
export default function GaragesScreen() {
  return <SearchScreen back="/owner/profile" />;
}
