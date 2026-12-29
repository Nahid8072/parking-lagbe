/** For a `ref`: brings this part of a scrolling sheet into view, without moving anything around the sheet. */
export function scrollToMe(node: unknown) {
  if (!(node instanceof HTMLElement)) return;
  const area = node.closest<HTMLElement>('[data-scroll-area]');
  if (area) area.scrollTop += node.getBoundingClientRect().top - area.getBoundingClientRect().top - (area.clientHeight - node.clientHeight) / 2;
}

/** After a check found mistakes: goes to the first one on the screen. */
export function showFirstError() {
  requestAnimationFrame(() => {
    // Earlier pages of a stack stay in the document, hidden.
    const note = [...document.querySelectorAll<HTMLElement>('[data-error]')].find((e) => e.checkVisibility());
    const field = note?.parentElement;
    if (!field) return;
    field.scrollIntoView({ block: 'center' });
    field.querySelector<HTMLElement>('input, textarea, button, [role=button]')?.focus({ preventScroll: true });
  });
}
