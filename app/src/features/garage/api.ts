import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import type { VehicleType } from '@/features/account/api';
import { api } from '@/lib/api';
import { useSession } from '@/lib/session';

/** What an owner sees of their own garage. */
export type Garage = {
  id: string;
  name: string;
  address: string;
  division: string | null;
  district: string;
  area: string;
  landmark: string | null;
  postal_code: string | null;
  latitude: number;
  longitude: number;
  price_per_hour: string;
  total_spaces: number;
  /** At this moment. */
  spaces_left: number;
  vehicle_type: VehicleType;
  open_time: string;
  close_time: string;
  description: string | null;
  is_active: boolean;
  is_suspended: boolean;
  avg_rating: string;
  review_count: number;
  amenity_ids: string[];
  image_path: string | null;
  updated_at: string;
  /** Drivers may pay the owner on the spot. */
  pay_at_garage: boolean;
  /** Works on this website now. The same for every garage. */
  pay_online: boolean;
};

/** What the form sends. */
export type GarageInput = Record<'name' | 'address' | 'division' | 'district' | 'area' | 'landmark' | 'postal_code', string> &
  Pick<Garage, 'latitude' | 'longitude' | 'price_per_hour' | 'total_spaces' | 'vehicle_type' | 'open_time' | 'close_time' | 'is_active' | 'pay_at_garage' | 'amenity_ids'> & {
    description: string;
    image_path: string;
  };

const path = '/v1/owner/garages';

function useKey() {
  const session = useSession();
  return ['garages', session.status === 'user' ? session.id : undefined];
}

export function useGarages() {
  const key = useKey();
  return useQuery({ queryKey: key, enabled: !!key[1], queryFn: ({ signal }) => api<Garage[]>(path, { signal }) });
}

export function useGarage(id: string) {
  const key = useKey();
  return useQuery({ queryKey: [...key, id], enabled: !!key[1], queryFn: ({ signal }) => api<Garage>(`${path}/${encodeURIComponent(id)}`, { signal }) });
}

/** Adds a garage, or changes the one with this ID. */
export function useSaveGarage(id?: string) {
  const key = useKey();
  const cache = useQueryClient();
  return useMutation({
    mutationFn: (body: Partial<GarageInput>) => (id ? api<Garage>(`${path}/${id}`, { method: 'PATCH', body }) : api<Garage>(path, { method: 'POST', body })),
    onSuccess: (garage) => {
      cache.setQueryData([...key, garage.id], garage);
      return cache.invalidateQueries({ queryKey: key, exact: true });
    },
  });
}

export const useAmenities = () =>
  useQuery({ queryKey: ['amenities'], staleTime: 3_600_000, queryFn: ({ signal }) => api<{ id: string; name: string }[]>('/v1/amenities', { signal }) });
