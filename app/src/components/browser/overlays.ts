// What every open sheet and dialog shares: the browser's Back button, the page behind
// it, and where the focus goes afterwards. Only the top one reacts.
type Entry = { id: number; node: HTMLElement; close: () => void };

const open: Entry[] = [];
let lastId = 0;
let popsToIgnore = 0;
let listening = false;

const idInHistory = () => (window.history.state as { overlay?: number } | null)?.overlay;

// The page behind cannot be scrolled, tapped or focused, and screen readers skip it.
function lockPage() {
  const top = open.at(-1);
  for (const child of document.body.children) {
    if (child instanceof HTMLElement && !('toasts' in child.dataset)) child.inert = !!top && child !== top.node;
  }
}

function onPopState(event: PopStateEvent) {
  if (popsToIgnore > 0) {
    popsToIgnore--;
    event.stopImmediatePropagation();
    return;
  }
  const top = open.at(-1);
  if (top && idInHistory() !== top.id) {
    event.stopImmediatePropagation(); // the page stays, so the router must not react
    top.close();
  }
}

function onKeyDown(event: KeyboardEvent) {
  const top = open.at(-1);
  if (!top) return;
  if (event.key === 'Escape') {
    event.preventDefault();
    top.close();
  } else if (event.key === 'Tab') {
    keepFocusInside(event, top.node);
  }
}

function keepFocusInside(event: KeyboardEvent, node: HTMLElement) {
  const items = [...node.querySelectorAll<HTMLElement>('a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"])')].filter(
    (e) => !e.hasAttribute('disabled') && e.checkVisibility(),
  );
  const first = items[0];
  const last = items.at(-1);
  const now = document.activeElement;
  if (!first || !last) {
    event.preventDefault();
  } else if (event.shiftKey ? now === first || !items.includes(now as HTMLElement) : now === last) {
    event.preventDefault();
    (event.shiftKey ? last : first).focus();
  }
}

function removeLeftOver() {
  const leftOver = idInHistory();
  if (leftOver === undefined || open.some((o) => o.id === leftOver)) return;
  popsToIgnore++;
  window.history.back();
}

/** Wait for this between closing an overlay and going to another page: both change the browser's history. */
export async function overlaysClosed() {
  for (let tries = 0; tries < 60 && (open.length > 0 || popsToIgnore > 0); tries++) await new Promise((done) => setTimeout(done, 16));
}

/** Call when an overlay appears. Returns what to call when it starts to close. */
export function registerOverlay(node: HTMLElement, panel: HTMLElement, close: () => void) {
  if (!listening) {
    listening = true;
    // Capture, so this runs before the router's own listener.
    window.addEventListener('popstate', onPopState, { capture: true });
    document.addEventListener('keydown', onKeyDown);
  }
  const entry: Entry = { id: ++lastId, node, close };
  const focusedBefore = document.activeElement;
  open.push(entry);
  // One extra history entry for the same page, so Back closes the overlay.
  window.history.pushState({ ...window.history.state, overlay: entry.id }, '');
  lockPage();
  (panel.querySelector<HTMLElement>('[data-autofocus]') ?? panel).focus({ preventScroll: true });

  return () => {
    open.splice(open.indexOf(entry), 1);
    lockPage();
    if (node.isConnected) removeLeftOver();
    // The page went away with its overlay, for example because the session ended. The router
    // is about to write the new address, usually over our entry, so let it go first.
    else setTimeout(removeLeftOver, 100);
    if (focusedBefore instanceof HTMLElement && focusedBefore.isConnected) focusedBefore.focus({ preventScroll: true });
  };
}

/** Keeps the overlay inside the part of the screen that the keyboard leaves free. */
export function followKeyboard(node: HTMLElement) {
  const view = window.visualViewport;
  if (!view) return () => {};
  const fit = () => {
    const covered = view.scale === 1 && window.innerHeight - view.height > 1;
    node.style.bottom = covered ? 'auto' : '';
    node.style.height = covered ? `${view.height}px` : '';
    node.style.top = covered ? `${view.offsetTop}px` : '';
  };
  fit();
  view.addEventListener('resize', fit);
  view.addEventListener('scroll', fit);
  return () => {
    view.removeEventListener('resize', fit);
    view.removeEventListener('scroll', fit);
  };
}

/** Lets a finger pull the panel down by its handle. */
export function dragToClose(handle: HTMLElement, panel: HTMLElement, close: () => void) {
  let from: number | null = null;
  const down = (e: PointerEvent) => {
    from = e.clientY;
    handle.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent) => {
    if (from !== null) panel.style.transform = `translateY(${Math.max(0, e.clientY - from)}px)`;
  };
  const up = (e: PointerEvent) => {
    if (from === null) return;
    const far = e.type === 'pointerup' && e.clientY - from > 80;
    from = null;
    if (far) close(); // the closing animation starts where the finger left the panel
    else panel.style.transform = '';
  };
  handle.addEventListener('pointerdown', down);
  handle.addEventListener('pointermove', move);
  handle.addEventListener('pointerup', up);
  handle.addEventListener('pointercancel', up);
  return () => {
    handle.removeEventListener('pointerdown', down);
    handle.removeEventListener('pointermove', move);
    handle.removeEventListener('pointerup', up);
    handle.removeEventListener('pointercancel', up);
  };
}
