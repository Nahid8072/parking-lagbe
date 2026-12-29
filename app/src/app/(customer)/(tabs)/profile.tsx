import { SignedInOnly } from '@/components/nav/SignedInOnly';
import ProfileScreen from '@/features/account/ProfileScreen';

export default function ProfileTab() {
  return (
    <SignedInOnly title="Profile" icon="user" text="Sign in to see your profile and your vehicles.">
      <ProfileScreen />
    </SignedInOnly>
  );
}
