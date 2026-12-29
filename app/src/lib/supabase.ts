import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { Platform } from 'react-native';

import { linkPaths } from '@/components/browser/authLink';

// The web server draws pages for everyone, so it never holds a session.
const onServer = typeof window === 'undefined';

// Used for sign-in, image upload and realtime only. Business data goes through the Go API.
export const supabase = createClient(
  process.env.EXPO_PUBLIC_SUPABASE_URL!,
  process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
  {
    auth: {
      storage: Platform.OS === 'web' ? undefined : AsyncStorage,
      autoRefreshToken: !onServer,
      persistSession: !onServer,
      // Links from emails carry the session itself, so they work on any device.
      flowType: 'implicit',
      detectSessionInUrl: Platform.OS === 'web' && !onServer && ((url, params) => linkPaths.includes(url.pathname) && !!params.access_token),
    },
  },
);
