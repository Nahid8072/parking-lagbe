import { Notice } from '@/components/ui/Notice';

/** PRD 16.7: a payment in the sandbox must not look like a real one. */
export const TestNotice = () => <Notice tone="info">Test payment. No real money is taken.</Notice>;
