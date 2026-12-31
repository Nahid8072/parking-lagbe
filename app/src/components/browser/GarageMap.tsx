import { AdvancedMarker, useMap } from '@vis.gl/react-google-maps';
import { useEffect, useEffectEvent, useRef, useState, type ReactNode } from 'react';

import { breakpoints } from '@/theme';

import { Icon } from './Icon';
import { below, group, zoomFor } from './mapMath';
import { fromGoogle, MapFrame, toGoogle } from './MapFrame';
import type { Position } from './position';

export type Pin = Position & { id: string; full: boolean; label: string };
export type MapArea = Position & { radius: number };

type Props = {
  pins: Pin[];
  /** What to show. A new `key` moves the map. `whole` fits the circle into the map, otherwise the circle goes around the map. */
  view: { key: string; area: MapArea; whole: boolean };
  /** False while the list hides the map. */
  visible: boolean;
  me: Position | null;
  selected?: string;
  best?: string;
  maxRadius: number;
  onSelect: (id: string) => void;
  /** After the person moved the map and let it rest. Returns the key that this area gets in `view`. */
  onMove: (area: MapArea) => string;
  fallback: ReactNode;
};

const rest = 400;
const closest = 18;

export default function GarageMap(props: Props) {
  const { area } = props.view;
  return (
    <MapFrame fallback={props.fallback} defaultCenter={toGoogle(area)} defaultZoom={13} minZoom={6}>
      <Inside {...props} />
    </MapFrame>
  );
}

function Inside({ pins, view, visible, me, selected, best, maxRadius, onSelect, onMove }: Props) {
  const map = useMap()!;
  const [zoom, setZoom] = useState(() => map.getZoom() ?? 13);
  const shown = useRef<string>(undefined);
  // Our own moves must not start a search.
  const ours = useRef(true);
  // They may drag before the map has come to rest for the first time.
  const dragged = useRef(false);
  const camera = useRef('');
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const read = () => `${map.getCenter()?.lat().toFixed(5)},${map.getCenter()?.lng().toFixed(5)},${map.getZoom()}`;
  const hidden = () => !map.getDiv().offsetWidth;

  const show = useEffectEvent(() => {
    if (hidden()) return;
    shown.current = view.key;
    clearTimeout(timer.current);
    dragged.current = false;
    const before = read();
    const { offsetWidth: w, offsetHeight: h } = map.getDiv();
    const pixels = view.whole ? Math.min(w, h) / 2 : Math.hypot(w, h) / 2;
    // Half a level of tolerance, because the radius of a seen area was rounded.
    map.moveCamera({ center: toGoogle(view.area), zoom: zoomFor(view.area.latitude, view.area.radius * (view.whole ? 1 : 0.9), pixels) });
    camera.current = read();
    ours.current = camera.current !== before;
    setZoom(map.getZoom() ?? 13);
  });
  useEffect(() => {
    if (visible && shown.current !== view.key) show();
  }, [visible, view.key]);

  const report = useEffectEvent(() => {
    const center = map.getCenter()?.toJSON();
    const corner = map.getBounds()?.getNorthEast().toJSON();
    if (hidden() || !center || !corner) return;
    const metres = Math.hypot((corner.lat - center.lat) * 111_320, (corner.lng - center.lng) * 111_320 * Math.cos((center.lat * Math.PI) / 180));
    shown.current = onMove({ ...fromGoogle(center), radius: Math.round(Math.min(maxRadius, Math.max(200, metres))) });
  });
  const settled = useEffectEvent(() => {
    if (hidden()) return;
    setZoom(map.getZoom() ?? 13);
    const now = read();
    const moved = dragged.current || (camera.current !== '' && now !== camera.current && !ours.current);
    camera.current = now;
    ours.current = false;
    dragged.current = false;
    if (moved) {
      clearTimeout(timer.current);
      timer.current = setTimeout(() => report(), rest);
    }
  });
  useEffect(() => {
    const listeners = [
      map.addListener('idle', () => settled()),
      map.addListener('dragstart', () => {
        dragged.current = true;
        clearTimeout(timer.current);
      }),
    ];
    return () => {
      clearTimeout(timer.current);
      listeners.forEach((l) => l.remove());
    };
  }, [map]);

  // The sheet covers the lower part of a phone, so the chosen pin moves up.
  const reveal = useEffectEvent(() => {
    const pin = pins.find((p) => p.id === selected);
    const { offsetHeight: h } = map.getDiv();
    if (!pin || hidden() || window.innerWidth >= breakpoints.tablet) return;
    clearTimeout(timer.current);
    ours.current = true;
    map.panTo(toGoogle(below(pin, h * 0.35, map.getZoom() ?? 13)));
  });
  useEffect(() => {
    if (selected) reveal();
  }, [selected]);

  function open(items: Pin[]) {
    if ((map.getZoom() ?? 0) >= closest) {
      // Garages at the same place never come apart, so each tap shows the next one.
      onSelect((items.find((p) => p.id > (selected ?? '')) ?? items[0]).id);
      return;
    }
    const middle = (of: (p: Pin) => number) => (Math.min(...items.map(of)) + Math.max(...items.map(of))) / 2;
    ours.current = false;
    map.moveCamera({ center: { lat: middle((p) => p.latitude), lng: middle((p) => p.longitude) }, zoom: Math.min(closest, (map.getZoom() ?? 13) + 2) });
  }

  return (
    <>
      {me && (
        <AdvancedMarker position={toGoogle(me)} title="You are here" anchorLeft="-50%" anchorTop="-50%" zIndex={1}>
          <div data-me="" />
        </AdvancedMarker>
      )}
      {group(pins, zoom, zoom < closest ? selected : undefined).map(({ center, items }) => {
        const [first] = items;
        const many = items.length > 1;
        const on = items.some((p) => p.id === selected);
        return (
          <AdvancedMarker
            key={many ? `group ${first.id}` : first.id}
            position={toGoogle(center)}
            title={many ? `${items.length} garages` : first.label}
            anchorLeft="-50%"
            anchorTop="-50%"
            zIndex={on ? 4 : many ? 3 : 2}
            onClick={() => (many ? open(items) : onSelect(first.id))}
          >
            {/* Hidden, so that the title is read aloud and not "P". */}
            <div aria-hidden="true" data-pin={many ? 'group' : first.full ? 'full' : 'free'} data-selected={on ? '' : undefined} data-best={items.some((p) => p.id === best) ? '' : undefined}>
              <div>{many ? items.length : first.full ? <Icon name="ban" size={16} color="white" /> : 'P'}</div>
            </div>
          </AdvancedMarker>
        );
      })}
    </>
  );
}
