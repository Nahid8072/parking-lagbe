import { keepPreviousData, useQuery } from '@tanstack/react-query';

import type { Position } from '@/components/browser/position';
import type { VehicleType } from '@/features/account/api';
import { api } from '@/lib/api';
import { roundPosition } from '@/lib/distance';

import { instant, type Period } from './period';

/** One garage in a list or on the map. */
export type Found = {
  id: string;
  name: string;
  address: string;
  area: string;
  district: string;
  latitude: number;
  longitude: number;
  price_per_hour: string;
  /** For the chosen period. */
  total_price: string;
  avg_rating: number;
  review_count: number;
  open_time: string;
  close_time: string;
  distance_m: number;
  /** All through the chosen period. */
  spaces_left: number;
  amenities: string[];
  image_path: string | null;
};
export type Reason = 'best_match' | 'nearest' | 'cheapest' | 'best_rated';
export type Results = { total: number; garages: Found[]; picks: { for: Reason[]; garage: Found }[] };

/** The part of the map or of the town to look in. */
export type Area = Position & { radius: number };
export type Sort = 'distance' | 'price' | 'rating';
export type Filters = { vehicle: VehicleType; maxPrice: string; amenities: string[]; available: boolean; sort: Sort };

export const maxRadius = 25_000;

const periodParams = (p: Period) => ({ from: instant(p.day, p.from), to: instant(p.day, p.to) });

/** `near` is where distances are measured from. */
export function useSearch(area: Area, near: Position, period: Period | null, f: Filters) {
  const from = roundPosition(near);
  const at = roundPosition(area);
  const params = new URLSearchParams({
    lat: String(at.latitude),
    lng: String(at.longitude),
    radius: String(area.radius),
    ...((from.latitude !== at.latitude || from.longitude !== at.longitude) && { near_lat: String(from.latitude), near_lng: String(from.longitude) }),
    ...(period && periodParams(period)),
    vehicle: f.vehicle,
    ...(f.maxPrice && { max_price: f.maxPrice }),
    ...(f.amenities.length > 0 && { amenities: f.amenities.join(',') }),
    ...(f.available && { available: 'true' }),
    sort: f.sort,
  }).toString();
  return useQuery({
    queryKey: ['search', params],
    enabled: !!period,
    placeholderData: keepPreviousData,
    queryFn: ({ signal }) => api<Results>(`/v1/garages/search?${params}`, { signal }),
  });
}

export type Details = Omit<Found, 'distance_m'> & {
  landmark: string | null;
  postal_code: string | null;
  total_spaces: number;
  /** All through the chosen period. */
  is_open: boolean;
  vehicle_type: VehicleType;
  description: string | null;
};

export const useDetails = (id: string, period: Period | null) =>
  useQuery<Details>({
    queryKey: ['garage', id, period],
    enabled: !!period,
    // Another time of the same garage: keep the page and only change the numbers.
    placeholderData: (previous) => (previous?.id === id ? previous : undefined),
    queryFn: ({ signal }) => api<Details>(`/v1/garages/${encodeURIComponent(id)}?${new URLSearchParams(periodParams(period!))}`, { signal }),
  });

export type Matches = {
  garages: { id: string; name: string; area: string; district: string }[];
  areas: (Position & { name: string; district: string; garages: number })[];
  /** From Google, and only when we have nothing ourselves. */
  places: { id: string; name: string; detail: string }[];
  incomplete: boolean;
};

export const useMatches = (text: string, session: string, open: boolean) =>
  useQuery({
    queryKey: ['places', text],
    enabled: open,
    placeholderData: keepPreviousData,
    queryFn: ({ signal }) => api<Matches>(`/v1/places?${new URLSearchParams({ q: text, session })}`, { signal }),
  });

export const placePosition = (id: string, session: string) => api<Position>(`/v1/places/${encodeURIComponent(id)}?session=${session}`);

/** Joins the typing and the choice of one person into one bill. */
export function newSession(): string {
  const hex = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');
  return hex.replace(/^(.{8})(.{4}).(.{3}).(.{3})(.{12})$/, '$1-$2-4$3-a$4-$5');
}
