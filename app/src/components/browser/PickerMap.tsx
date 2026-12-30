import { AdvancedMarker, useMap } from '@vis.gl/react-google-maps';
import { useEffect, useEffectEvent, useRef, type ReactNode } from 'react';

import { fromGoogle, MapFrame, toGoogle } from './MapFrame';
import type { Position } from './position';

type Props = { position: Position | null; /** Where to look while nothing is chosen. */ start: Position; onMove: (p: Position) => void; fallback: ReactNode };

const near = 17;
const same = (a: Position | null, b: Position | null) => a?.latitude === b?.latitude && a?.longitude === b?.longitude;

/** A map with one marker. A tap puts it down, and it can be dragged. */
export default function PickerMap({ position, start, onMove, fallback }: Props) {
  return (
    <MapFrame
      fallback={fallback}
      defaultCenter={toGoogle(position ?? start)}
      defaultZoom={position ? near : 12}
      onClick={(e) => e.detail.latLng && onMove(fromGoogle(e.detail.latLng))}
    >
      <Marker position={position} onMove={onMove} />
    </MapFrame>
  );
}

function Marker({ position, onMove }: Pick<Props, 'position' | 'onMove'>) {
  const map = useMap()!;
  const last = useRef(position);
  // A position that was typed or came from the phone may be far from what the map shows.
  const follow = useEffectEvent(() => {
    if (!position || same(position, last.current)) return;
    last.current = position;
    const seen = map.getBounds()?.contains(toGoogle(position)) && (map.getZoom() ?? 0) >= 15;
    if (!seen) map.moveCamera({ center: toGoogle(position), zoom: near });
  });
  useEffect(() => follow(), [position?.latitude, position?.longitude]);
  if (!position) return null;
  return (
    <AdvancedMarker
      position={toGoogle(position)}
      title="The entrance of the garage"
      draggable
      anchorLeft="-50%"
      anchorTop="-50%"
      onDragEnd={(e) => {
        const p = e.latLng && fromGoogle(e.latLng.toJSON());
        if (p) onMove(p);
      }}
    >
      <div aria-hidden="true" data-pin="free" data-selected="">
        <div>P</div>
      </div>
    </AdvancedMarker>
  );
}
