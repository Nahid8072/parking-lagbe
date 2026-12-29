import PartsScreen from '@/features/dev/PartsScreen';

import NotFoundScreen from '../+not-found';

// Only when EXPO_PUBLIC_SHOW_PARTS=1. Never set it on a public site. The browser's code gets
// the value when it is built, the server reads it when it runs, so set it for both.
export default process.env.EXPO_PUBLIC_SHOW_PARTS === '1' ? PartsScreen : NotFoundScreen;
