import { Guard } from '@/components/nav/Guard';
import PaymentScreen from '@/features/payment/PaymentScreen';

/** Someone whose sign-in ended while they paid signs in and returns here. */
export default function PaymentPage() {
  return (
    <Guard role="user">
      <PaymentScreen />
    </Guard>
  );
}
