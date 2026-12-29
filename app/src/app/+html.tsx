import { ScrollViewStyleReset, useServerDocumentContext } from 'expo-router/html';
import type { PropsWithChildren } from 'react';

import { takeLinkScript } from '@/components/browser/authLink';
import { globalCss } from '@/components/browser/globalCss';
import { colors } from '@/theme';

// The HTML around every page. It runs on the server only.
export default function Root({ children }: PropsWithChildren) {
  // The component styles, page titles and scripts. Without them the page has no layout and never starts.
  const { htmlAttributes, bodyAttributes, headNodes, bodyNodes } = useServerDocumentContext();
  return (
    <html lang="en" {...htmlAttributes}>
      <head>
        <meta charSet="utf-8" />
        <script dangerouslySetInnerHTML={{ __html: takeLinkScript }} />
        {/* viewport-fit=cover makes the safe-area values work on phones with a notch.
            interactive-widget keeps the active field above the keyboard on Android.
            Never add maximum-scale or user-scalable=no: people must be able to zoom. */}
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content" />
        <meta name="description" content="Find, book and pay for parking near you in Bangladesh." />
        <meta name="theme-color" content={colors.primary} />
        <link rel="manifest" href="/manifest.json" />
        <link rel="apple-touch-icon" href="/icon-192.png" />
        <link rel="preload" href="/fonts/inter.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="preload" href="/fonts/taka.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <ScrollViewStyleReset />
        <style dangerouslySetInnerHTML={{ __html: globalCss }} />
        {headNodes}
      </head>
      <body {...bodyAttributes}>
        {children}
        {bodyNodes}
      </body>
    </html>
  );
}
