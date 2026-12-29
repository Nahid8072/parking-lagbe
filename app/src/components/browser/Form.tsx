import type { ReactNode } from 'react';

import { space } from '@/theme';

/** Password managers look for a real form. Its fields and button do the sending, never the browser. */
export function Form({ children }: { children: ReactNode }) {
  return (
    <form noValidate onSubmit={(e) => e.preventDefault()} style={{ display: 'flex', flexDirection: 'column', gap: space.lg, margin: 0 }}>
      {children}
    </form>
  );
}
