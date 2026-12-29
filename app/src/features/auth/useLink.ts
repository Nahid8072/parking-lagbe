import { useEffect, useState } from 'react';

import { checkLink } from '@/lib/auth';

/** Whether the link that opened this page worked. */
export function useLink() {
  const [link, setLink] = useState<'checking' | 'good' | 'bad' | 'none'>('checking');
  useEffect(() => {
    let open = true;
    checkLink().then((l) => open && setLink(l));
    return () => {
      open = false;
    };
  }, []);
  return link;
}
