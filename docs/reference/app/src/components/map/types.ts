export type GaragePin = {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  spacesLeft: number;
};

export type GarageMapProps = {
  center: { latitude: number; longitude: number };
  me?: { latitude: number; longitude: number } | null;
  garages: GaragePin[];
  selectedId?: string | null;
  onSelect: (id: string) => void;
};

// PRD 13.2: purple = available, red = full, deep purple = selected
export const pinColor = (g: GaragePin, selectedId?: string | null) =>
  g.id === selectedId ? '#5B21B6' : g.spacesLeft > 0 ? '#7C3AED' : '#DC2626';

export const pinLabel = (g: GaragePin) =>
  `${g.name}, ${g.spacesLeft > 0 ? `${g.spacesLeft} spaces available` : 'full'}`;
