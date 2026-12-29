import { LegalScreen } from '@/features/auth/LegalScreen';

export default function TermsScreen() {
  return (
    <LegalScreen
      title="Terms"
      points={['Parking Lagbe is not open to the public yet. Use it for testing only.', 'Give true details about yourself, and use only your own account.']}
    />
  );
}
