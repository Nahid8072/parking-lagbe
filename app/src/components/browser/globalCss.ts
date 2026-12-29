import { breakpoints, colors, contentWidth, curves, durations, fontFamily, layers, radius, space } from '@/theme';

// CSS for what React Native styles cannot say: media queries, keyframes and focus rings.
// It is written into the HTML, so the first paint is already right on every width.
// Doubled selectors win over the single classes that React Native for web makes.
const tablet = `@media (min-width: ${breakpoints.tablet}px)`;
const desktop = `@media (min-width: ${breakpoints.desktop}px)`;

export const globalCss = `
@font-face { font-family: Inter; src: url(/fonts/inter.woff2) format('woff2'); font-weight: 400 700; font-display: optional; }
@font-face { font-family: Taka; src: url(/fonts/taka.woff2) format('woff2'); font-weight: 400 700; font-display: swap; unicode-range: U+09F3; }
body { background: ${colors.background}; font-family: ${fontFamily}; overscroll-behavior-y: none; -webkit-tap-highlight-color: transparent; }
button, a, [role=button] { touch-action: manipulation; }
input, select, textarea { font-size: 16px; scroll-margin: ${space.xxl}px 0 72px; }
:focus-visible { outline: 3px solid ${colors.primary}; outline-offset: 2px; }
[tabindex="-1"]:focus-visible { outline: none; }

[data-page][data-page] { width: 100%; max-width: ${contentWidth}px; margin: 0 auto; padding: ${space.lg}px; }
[data-only=desktop][data-only] { display: none; }
[data-grid][data-grid] { display: grid; grid-template-columns: minmax(0, 1fr); gap: ${space.lg}px; align-items: start; }
${tablet} { [data-page][data-page] { padding: ${space.xl}px; } [data-grid][data-grid] { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
${desktop} {
  [data-only=desktop][data-only] { display: flex; }
  [data-only=phone][data-only] { display: none; }
}

[data-enter][data-enter] { animation: page-in ${durations.page}ms ${curves.out}; }
[data-shimmer][data-shimmer] { animation: shimmer ${durations.shimmer}ms ease-in-out infinite alternate; }
[data-spin][data-spin] { animation: spin ${durations.spin}ms linear infinite; }
@keyframes page-in { from { opacity: 0; transform: translateY(8px); } }
@keyframes shimmer { to { opacity: 0.45; } }
@keyframes spin { to { transform: rotate(360deg); } }

[data-overlay] { position: fixed; inset: 0; display: flex; align-items: flex-end; justify-content: center; z-index: ${layers.sheet}; }
[data-overlay=dialog] { align-items: center; padding: ${space.lg}px; z-index: ${layers.dialog}; }
[data-backdrop] { position: absolute; inset: 0; background: ${colors.backdrop}; animation: fade-in ${durations.open}ms ${curves.open}; }
[data-panel] { position: relative; box-sizing: border-box; display: flex; flex-direction: column; width: 100%; max-width: 480px; max-height: 90%;
  background: ${colors.white}; border-radius: ${radius.card}px ${radius.card}px 0 0; overflow: hidden; animation: sheet-in ${durations.open}ms ${curves.open}; }
[data-overlay=dialog] [data-panel] { border-radius: ${radius.card}px; animation-name: dialog-in; }
[data-overlay=full] [data-panel] { height: 100%; max-height: none; border-radius: 0; }
[data-scroll-area][data-scroll-area] { overscroll-behavior: contain; }
[data-drag-handle] { touch-action: none; cursor: grab; padding: ${space.md}px 0 ${space.sm}px; flex-shrink: 0; }
[data-grip] { width: 40px; height: 4px; margin: 0 auto; border-radius: 2px; background: ${colors.border}; }
[data-closing] [data-backdrop] { animation: fade-out ${durations.close}ms ${curves.in} forwards; }
[data-closing] [data-panel] { animation: sheet-out ${durations.close}ms ${curves.in} forwards; }
[data-closing][data-overlay=dialog] [data-panel] { animation-name: dialog-out; }
${tablet} {
  [data-overlay] { align-items: center; padding: ${space.xl}px; }
  [data-panel] { border-radius: ${radius.card}px; animation-name: dialog-in; }
  [data-closing] [data-panel] { animation-name: dialog-out; }
  [data-drag-handle] { display: none; }
  [data-overlay=full] [data-panel] { height: auto; max-width: 640px; max-height: 90%; border-radius: ${radius.card}px; }
}
@keyframes fade-in { from { opacity: 0; } }
@keyframes fade-out { to { opacity: 0; } }
@keyframes sheet-in { from { transform: translateY(100%); } }
@keyframes sheet-out { to { transform: translateY(100%); } }
@keyframes dialog-in { from { opacity: 0; transform: translateY(8px); } }
@keyframes dialog-out { to { opacity: 0; transform: translateY(8px); } }

[data-toasts] { position: fixed; z-index: ${layers.toast}; left: 0; right: 0; bottom: calc(72px + env(safe-area-inset-bottom)); padding: 0 ${space.lg}px;
  display: flex; flex-direction: column; align-items: center; gap: ${space.sm}px; pointer-events: none; }
[data-toast] { width: 100%; max-width: 480px; pointer-events: auto; animation: dialog-in ${durations.page}ms ${curves.out}; }
${desktop} { [data-toasts] { bottom: ${space.xl}px; } }

@media (prefers-reduced-motion: reduce) {
  *, ::before, ::after { animation-duration: .01ms !important; animation-iteration-count: 1 !important; transition-duration: .01ms !important; scroll-behavior: auto !important; }
  [data-enter][data-enter], [data-panel], [data-backdrop], [data-toast], [data-shimmer][data-shimmer], [data-spin][data-spin] { animation: none !important; }
}`;
