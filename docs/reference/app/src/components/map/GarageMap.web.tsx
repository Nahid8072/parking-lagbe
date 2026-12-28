import { AdvancedMarker, APIProvider, Map } from '@vis.gl/react-google-maps';

import { pinColor, pinLabel, type GarageMapProps } from './types';

export function GarageMap({ center, me, garages, selectedId, onSelect }: GarageMapProps) {
  return (
    <APIProvider apiKey={process.env.EXPO_PUBLIC_GOOGLE_MAPS_WEB_KEY!}>
      <Map
        mapId={process.env.EXPO_PUBLIC_GOOGLE_MAPS_WEB_MAP_ID}
        defaultCenter={{ lat: center.latitude, lng: center.longitude }}
        defaultZoom={14}
        gestureHandling="greedy"
        style={{ width: '100%', height: '100%' }}
      >
        {me && (
          <AdvancedMarker position={{ lat: me.latitude, lng: me.longitude }} title="You are here">
            <div style={{ width: 16, height: 16, borderRadius: 8, background: '#2563EB', border: '2px solid #FFFFFF' }} />
          </AdvancedMarker>
        )}
        {garages.map((g) => (
          <AdvancedMarker
            key={g.id}
            position={{ lat: g.latitude, lng: g.longitude }}
            title={pinLabel(g)}
            onClick={() => onSelect(g.id)}
          >
            <div
              style={{
                width: 32, height: 32, borderRadius: 16, border: '2px solid #FFFFFF', color: '#FFFFFF', fontWeight: 700,
                display: 'flex', alignItems: 'center', justifyContent: 'center', background: pinColor(g, selectedId),
              }}
            >
              P
            </div>
          </AdvancedMarker>
        ))}
      </Map>
    </APIProvider>
  );
}
