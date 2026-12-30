import { useEffect, useEffectEvent, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

import { durations } from '@/theme';

import { dragToClose, followKeyboard, registerOverlay } from './overlays';
import { useReducedMotion } from './useReducedMotion';

type Props = {
  open: boolean;
  onClose: () => void;
  /** A sheet is a sheet on phones and a dialog from 768 px. `full` fills a phone's screen. A dialog is always in the centre. */
  kind: 'sheet' | 'full' | 'dialog';
  role?: 'dialog' | 'alertdialog';
  labelledBy: string;
  describedBy?: string;
  children: ReactNode;
};

export function Overlay({ open, ...rest }: Props) {
  const reduced = useReducedMotion();
  const [shown, setShown] = useState(open);
  if (open && !shown) setShown(true);

  // Stay on the page until the closing animation has played.
  useEffect(() => {
    if (open || !shown) return;
    const timer = setTimeout(() => setShown(false), reduced ? 0 : durations.close);
    return () => clearTimeout(timer);
  }, [open, shown, reduced]);

  if (!shown || typeof document === 'undefined') return null;
  return createPortal(<Layer open={open} {...rest} />, document.body);
}

function Layer({ open, onClose, kind, role = 'dialog', labelledBy, describedBy, children }: Props) {
  const layer = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const handle = useRef<HTMLDivElement>(null);
  const close = useEffectEvent(onClose);

  useEffect(() => {
    if (!open || !layer.current || !panel.current) return;
    const stop = [
      registerOverlay(layer.current, panel.current, () => close()),
      followKeyboard(layer.current),
      ...(handle.current ? [dragToClose(handle.current, panel.current, () => close())] : []),
    ];
    return () => stop.forEach((f) => f());
  }, [open]);

  return (
    <div ref={layer} data-overlay={kind} data-closing={open ? undefined : ''}>
      <div data-backdrop="" onClick={onClose} />
      <div ref={panel} data-panel="" role={role} aria-modal="true" aria-labelledby={labelledBy} aria-describedby={describedBy} tabIndex={-1}>
        {kind === 'sheet' && (
          <div ref={handle} data-drag-handle="">
            <div data-grip="" />
          </div>
        )}
        {children}
      </div>
    </div>
  );
}
