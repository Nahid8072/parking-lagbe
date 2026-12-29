import { ScrollViewStyleReset, useServerDocumentContext } from 'expo-router/html';
import type { PropsWithChildren } from 'react';

// The HTML around every page. It runs on the server only.
export default function Root({ children }: PropsWithChildren) {
  // The component styles, page titles and scripts. Without them the page has no layout and never starts.
  const { htmlAttributes, bodyAttributes, headNodes, bodyNodes } = useServerDocumentContext();
  return (
    <html lang="en" {...htmlAttributes}>
      <head>
        <meta charSet="utf-8" />
        {/* viewport-fit=cover makes the safe-area values work on phones with a notch.
            Never add maximum-scale or user-scalable=no: people must be able to zoom. */}
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <meta name="theme-color" content="#7C3AED" />
        <link rel="manifest" href="/manifest.json" />
        <link rel="apple-touch-icon" href="/icon-192.png" />
        <ScrollViewStyleReset />
        <style dangerouslySetInnerHTML={{ __html: css }} />
        {headNodes}
      </head>
      <body {...bodyAttributes}>
        {children}
        {bodyNodes}
      </body>
    </html>
  );
}

const css = `
body { background: #F8F7FC; overscroll-behavior-y: none; -webkit-tap-highlight-color: transparent; }
button, a, [role=button] { touch-action: manipulation; }
input, select, textarea { font-size: 16px; }
:focus-visible { outline: 3px solid #7C3AED; outline-offset: 2px; }
@media (prefers-reduced-motion: reduce) {
  *, ::before, ::after { animation-duration: .01ms !important; animation-iteration-count: 1 !important; transition-duration: .01ms !important; scroll-behavior: auto !important; }
}`;
