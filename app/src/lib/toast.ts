export type ToastTone = 'success' | 'danger' | 'info';
export type ToastItem = { id: number; tone: ToastTone; text: string };

let items: ToastItem[] = [];
let lastId = 0;
const listeners = new Set<() => void>();

function set(next: ToastItem[]) {
  items = next;
  listeners.forEach((changed) => changed());
}

export const toasts = {
  get: () => items,
  subscribe: (changed: () => void) => {
    listeners.add(changed);
    return () => {
      listeners.delete(changed);
    };
  },
  remove: (id: number) => set(items.filter((t) => t.id !== id)),
};

function show(tone: ToastTone, text: string) {
  const id = ++lastId;
  set([...items.slice(-1), { id, tone, text }]); // at most two at once
  setTimeout(() => toasts.remove(id), tone === 'danger' ? 7000 : 4000);
}

/** A short message about something that just happened. Errors about a field go next to the field. */
export const toast = {
  success: (text: string) => show('success', text),
  error: (text: string) => show('danger', text),
  info: (text: string) => show('info', text),
};
