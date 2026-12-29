import { onlineManager, QueryClient } from '@tanstack/react-query';
import { Platform } from 'react-native';

import { ApiError } from './errors';

// The library assumes a connection until it hears otherwise, so tell it how the page started.
if (Platform.OS === 'web' && typeof window !== 'undefined') onlineManager.setOnline(navigator.onLine);

export const newQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        // Asking again does not help when the API refused. It may after a lost connection.
        retry: (failures, error) => failures < 2 && !(error instanceof ApiError && error.status < 500),
      },
    },
  });
