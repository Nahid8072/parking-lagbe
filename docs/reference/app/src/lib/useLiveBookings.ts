import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import { supabase } from './supabase';

/** The push only says "something changed"; the API stays the source of truth. */
export function useLiveBookings(userId: string) {
  const queryClient = useQueryClient();
  useEffect(() => {
    let active = true;
    const channel = supabase
      .channel(`user:${userId}`, { config: { private: true } })
      .on('broadcast', { event: 'booking_changed' }, () => {
        queryClient.invalidateQueries({ queryKey: ['bookings'] });
      });
    supabase.realtime.setAuth().then(() => active && channel.subscribe());
    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, [userId, queryClient]);
}
