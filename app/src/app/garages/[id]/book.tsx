import { Guard } from '@/components/nav/Guard';
import BookScreen from '@/features/booking/BookScreen';

/** Guests sign in first and return to the same time. */
export default function Book() {
  return (
    <Guard role="user">
      <BookScreen />
    </Guard>
  );
}
