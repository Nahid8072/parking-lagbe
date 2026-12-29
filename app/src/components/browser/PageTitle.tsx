import { useIsFocused } from 'expo-router';

const site = 'Parking Lagbe';

/**
 * The name of the browser tab. React moves <title> into the head, on the server too.
 * expo-router/head does not, so its titles are missing from the first HTML.
 * Tabs stay loaded in the background, so only the one on screen may set it.
 */
export function PageTitle({ children }: { children: string }) {
  return useIsFocused() ? <title>{children === site ? site : `${children} | ${site}`}</title> : null;
}
