import { APIProvider, Map, type MapProps } from '@vis.gl/react-google-maps';
import { useEffect, useEffectEvent, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';

import { MapLoading } from './MapSlot';
import type { Position } from './position';

export const toGoogle = (p: Position) => ({ lat: p.latitude, lng: p.longitude });
export const fromGoogle = (p: { lat: number; lng: number }): Position => ({ latitude: p.lat, longitude: p.lng });

const libraries = ['marker'];
const patience = 20_000;

// Google loads once per page, so a failure holds for every map until the page is reloaded.
let failed = false;
const watchers = new Set<() => void>();
function fail() {
  failed = true;
  watchers.forEach((w) => w());
}
function watch(changed: () => void) {
  watchers.add(changed);
  return () => void watchers.delete(changed);
}

type Props = MapProps & { fallback: ReactNode; children?: ReactNode };

/** Exists as soon as the map does. An event of the map would be missed when a map is used again. */
function Ready({ onReady }: { onReady: () => void }) {
  const ready = useEffectEvent(onReady);
  useEffect(() => ready(), []);
  return null;
}

/** A Google map that shows `fallback` when Google refuses the key, the quota is used up, or nothing arrives. */
export function MapFrame({ fallback, children, ...map }: Props) {
  const broken = useSyncExternalStore(watch, () => failed);
  const [state, setState] = useState<'loading' | 'slow' | 'ready'>('loading');
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Google calls this by its name when it does not accept the key.
    (window as unknown as { gm_authFailure: () => void }).gm_authFailure = fail;
    const timer = setTimeout(() => setState((s) => (s === 'loading' ? 'slow' : s)), patience);
    // For other refusals, such as a used up quota, it only draws a message of its own.
    const observer = new MutationObserver(() => {
      if (box.current?.querySelector('.gm-err-container')) fail();
    });
    if (box.current) observer.observe(box.current, { childList: true, subtree: true });
    return () => {
      clearTimeout(timer);
      observer.disconnect();
    };
  }, []);

  if (broken) return fallback;
  return (
    <div data-map="" ref={box}>
      <APIProvider apiKey={process.env.EXPO_PUBLIC_GOOGLE_MAPS_WEB_KEY!} libraries={libraries} language="en" region="BD" onError={fail}>
        <Map
          // Google's own ID for trying things out. Pins need some ID.
          mapId={process.env.EXPO_PUBLIC_GOOGLE_MAPS_WEB_MAP_ID || 'DEMO_MAP_ID'}
          reuseMaps
          gestureHandling="greedy"
          disableDefaultUI
          zoomControl
          clickableIcons={false}
          isFractionalZoomEnabled={false}
          {...map}
        >
          <Ready onReady={() => setState('ready')} />
          {children}
        </Map>
      </APIProvider>
      {state === 'loading' && <MapLoading />}
      {state === 'slow' && <div data-map-cover="">{fallback}</div>}
    </div>
  );
}
