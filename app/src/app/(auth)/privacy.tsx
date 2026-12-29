import { LegalScreen } from '@/features/auth/LegalScreen';

export default function PrivacyScreen() {
  return (
    <LegalScreen
      title="Privacy notice"
      points={[
        'We keep your name, email address, mobile number if you give one, and the vehicles you add. We use them to run your account and your bookings.',
        'Your password is stored only in a scrambled form that nobody can read.',
      ]}
    />
  );
}
