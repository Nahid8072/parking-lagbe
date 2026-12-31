/**
 * Goes to a page of another website in this tab, because phone browsers block new ones. The
 * promise ends when the person comes back with Back and the browser shows this page again as
 * it was, or after a while when nothing happened.
 */
export function leaveFor(address: string): Promise<void> {
  return new Promise((resolve) => {
    const back = () => {
      window.removeEventListener('pageshow', back);
      clearTimeout(timer);
      resolve();
    };
    const timer = setTimeout(back, 15_000);
    window.addEventListener('pageshow', back);
    window.location.assign(address);
  });
}
